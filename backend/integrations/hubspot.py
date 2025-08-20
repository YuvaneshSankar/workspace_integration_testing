# hubspot.py
# this file hooks up hubspot with our fastapi app
# handles login flow (oauth2), saves tokens in redis, grabs crm data (deals, contacts, etc)
# also refreshes tokens so user doesn’t have to keep logging in

import json
import secrets
from fastapi import Request, HTTPException
from fastapi.responses import HTMLResponse
import httpx
import asyncio
import base64
import requests
from integrations.integration_item import IntegrationItem
import os

from redis_client import add_key_value_redis, get_value_redis, delete_key_redis
from dotenv import load_dotenv

# load creds from .env so we don’t hardcode it here
load_dotenv()
CLIENT_ID = os.getenv("HUBSPOT_CLIENT_ID")
CLIENT_SECRET = os.getenv("HUBSPOT_CLIENT_SECRET")

# hubspot needs client_id:client_secret base64 encoded when we ask for tokens
encoded_client_id_secret = base64.b64encode(f'{CLIENT_ID}:{CLIENT_SECRET}'.encode()).decode()

# hubspot will redirect here after user clicks allow
REDIRECT_URI = 'http://localhost:8000/integrations/hubspot/oauth2callback'

# what we’re asking hubspot permission for (deals, contacts, companies etc)
REQUIRED_SCOPES = [
    'crm.objects.companies.read',
    'crm.objects.contacts.read',
    'crm.objects.deals.read',
    'crm.objects.line_items.read',
    'oauth'
]

# build base url we send user to for login
scope_string = "%20".join(REQUIRED_SCOPES)
authorization_url = f'https://app-na2.hubspot.com/oauth/authorize?client_id={CLIENT_ID}&redirect_uri={REDIRECT_URI}&scope={scope_string}'


# step 1: generate the login url
async def authorize_hubspot(user_id, org_id):
    # random string so nobody can fake login (csrf protection)
    state_data = {
        'state': secrets.token_urlsafe(32),
        'user_id': user_id,
        'org_id': org_id
    }

    if CLIENT_ID is None or CLIENT_SECRET is None:
        raise HTTPException(status_code=500, detail="HubSpot client credentials are not set.")

    # stash state in redis (temporary, just for validating when hubspot sends us back)
    encoded_state = json.dumps(state_data)
    await add_key_value_redis(f'hubspot_state:{org_id}:{user_id}', encoded_state, expire=600)

    # return full login url with our state attached
    return f'{authorization_url}&state={encoded_state}'


# step 2: hubspot sends us here after user logs in / approves
async def oauth2callback_hubspot(request: Request):
    # hubspot can return error=... if user denies
    if request.query_params.get('error'):
        raise HTTPException(status_code=400, detail=request.query_params.get('error'))

    # grab auth code + our state
    code = request.query_params.get('code')
    encoded_state = request.query_params.get('state')

    # decode our state json (user + org info)
    state_data = json.loads(encoded_state)
    original_state = state_data.get('state')
    user_id = state_data.get('user_id')
    org_id = state_data.get('org_id')

    # check redis to make sure state matches (prevents forgery)
    saved_state = await get_value_redis(f'hubspot_state:{org_id}:{user_id}')
    if not saved_state or original_state != json.loads(saved_state).get('state'):
        raise HTTPException(status_code=400, detail='State does not match.')

    # swap auth code for access_token + refresh_token
    async with httpx.AsyncClient() as client:
        token_response, _ = await asyncio.gather(
            client.post(
                'https://api.hubapi.com/oauth/v1/token',
                data={
                    'grant_type': 'authorization_code',
                    'code': code,
                    'redirect_uri': REDIRECT_URI,
                    'client_id': CLIENT_ID,
                    'client_secret': CLIENT_SECRET
                },
                headers={'Content-Type': 'application/x-www-form-urlencoded'}
            ),
            delete_key_redis(f'hubspot_state:{org_id}:{user_id}')  # cleanup so state can’t be reused
        )

    # save creds (expires in 1hr, but we can refresh)
    await add_key_value_redis(f'hubspot_credentials:{org_id}:{user_id}', json.dumps(token_response.json()), expire=3600)

    # tiny html page just closes the popup
    return HTMLResponse(content="<script>window.close();</script> auth success, you can close this")


# step 3: helper to grab saved creds from redis
async def get_hubspot_credentials(user_id, org_id):
    credentials = await get_value_redis(f'hubspot_credentials:{org_id}:{user_id}')
    if not credentials:
        raise HTTPException(status_code=404, detail="No HubSpot credentials found")
    return json.loads(credentials)


# step 4: convert hubspot raw api response -> IntegrationItem (our format)
async def create_integration_item_metadata_object(response_json):
    metadata = {}

    if 'properties' in response_json:
        properties = response_json['properties']
        metadata.update({
            'id': response_json.get('id', ''),
            'created_at': properties.get('createdate', ''),
            'updated_at': properties.get('hs_lastmodifieddate', ''),
            'object_type': response_json.get('object_type', 'unknown')
        })

        # figure out what object this is (deal/contact/company)
        if 'dealname' in properties:  # it’s a deal
            metadata.update({
                'name': properties.get('dealname', ''),
                'amount': properties.get('amount', ''),
                'stage': properties.get('dealstage', ''),
                'close_date': properties.get('closedate', '')
            })
        elif 'firstname' in properties:  # looks like a contact
            metadata.update({
                'name': f"{properties.get('firstname', '')} {properties.get('lastname', '')}".strip(),
                'email': properties.get('email', ''),
                'phone': properties.get('phone', '')
            })
        elif 'name' in properties:  # company most likely
            metadata.update({
                'name': properties.get('name', ''),
                'domain': properties.get('domain', ''),
                'industry': properties.get('industry', '')
            })

    return IntegrationItem(id=response_json.get('id', ''), name=metadata.get('name', 'Unnamed Item'), metadata=metadata)


# step 5: grab hubspot data (deals, contacts, companies, line items)
async def get_items_hubspot(credentials):
    if isinstance(credentials, str):
        credentials = json.loads(credentials)

    if not credentials or 'access_token' not in credentials:
        raise HTTPException(status_code=401, detail="Invalid HubSpot credentials")

    headers = {'Authorization': f'Bearer {credentials["access_token"]}', 'Content-Type': 'application/json'}
    items = []

    try:
        async with httpx.AsyncClient() as client:
            endpoints = [
                ('deals', 'https://api.hubapi.com/crm/v3/objects/deals'),
                ('contacts', 'https://api.hubapi.com/crm/v3/objects/contacts'),
                ('companies', 'https://api.hubapi.com/crm/v3/objects/companies'),
                ('line_items', 'https://api.hubapi.com/crm/v3/objects/line_items')
            ]

            # fire off all requests in parallel
            responses = await asyncio.gather(*[client.get(f"{url}?limit=100", headers=headers) for _, url in endpoints], return_exceptions=True)

            # handle each response
            for (object_type, _), response in zip(endpoints, responses):
                if isinstance(response, Exception):
                    continue
                if response.status_code == 200:
                    data = response.json()
                    for result in data.get('results', []):
                        result['object_type'] = object_type  # tag what type it was
                        items.append(await create_integration_item_metadata_object(result))

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching HubSpot items: {str(e)}")

    return {"items": items}


# step 6: refresh token when access_token dies (hubspot tokens expire fast)
async def refresh_hubspot_token(credentials, user_id, org_id):
    if isinstance(credentials, str):
        credentials = json.loads(credentials)

    if not credentials or 'refresh_token' not in credentials:
        raise HTTPException(status_code=401, detail="No refresh token available")

    # ask hubspot for new token using refresh_token
    async with httpx.AsyncClient() as client:
        response = await client.post(
            'https://api.hubapi.com/oauth/v1/token',
            data={
                'grant_type': 'refresh_token',
                'refresh_token': credentials['refresh_token'],
                'client_id': CLIENT_ID,
                'client_secret': CLIENT_SECRET
            },
            headers={'Content-Type': 'application/x-www-form-urlencoded'}
        )

    if response.status_code == 200:
        new_credentials = response.json()
        await add_key_value_redis(f'hubspot_credentials:{org_id}:{user_id}', json.dumps(new_credentials), expire=3600)
        return new_credentials
    else:
        raise HTTPException(status_code=401, detail="Failed to refresh token")
