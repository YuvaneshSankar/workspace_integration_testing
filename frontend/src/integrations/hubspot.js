// HubSpotIntegration.tsx
//this is where we integrate the backend urls using axios over here
import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  LinearProgress,
  Typography,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import axios from 'axios'; //the main fetching library, alternative and more enhnaced version of the standard fetch library

const StyledButton = styled(Button)(() => ({
  textTransform: 'none',
  fontSize: '14px',
  fontWeight: 500,
  borderRadius: '8px',
  padding: '8px 16px',
  backgroundColor: '#2a2a2a',
  color: '#e5e5e5',
  boxShadow: 'none',
  '&:hover': {
    backgroundColor: '#3a3a3a',
    boxShadow: 'none',
  },
  '&:active': {
    backgroundColor: '#444',
  },
  '&.connected': {
    backgroundColor: '#1f5c2e',
    color: '#d9f7e0',
    '&:hover': {
      backgroundColor: '#2a703a',
    },
  },
}));

export const HubSpotIntegration = ({ user, org, integrationParams, setIntegrationParams }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnectClick = async () => {
    try {
      setIsConnecting(true);
      const formData = new FormData();
      formData.append('user_id', user);
      formData.append('org_id', org);

      const response = await axios.post(
        `http://localhost:8000/integrations/hubspot/authorize`, //checking if the user is authorized
        formData
      );
      const authURL = response?.data;

      const newWindow = window.open(
        authURL,
        'HubSpot Authorization',
        'width=600, height=600'
      );

      const pollTimer = window.setInterval(() => {
        if (newWindow?.closed !== false) {
          window.clearInterval(pollTimer);
          handleWindowClosed();
        }
      }, 200);
    } catch (e) {
      setIsConnecting(false);
      alert(e?.response?.data?.detail);
    }
  };

  const handleWindowClosed = async () => {
    try {
      const formData = new FormData();
      formData.append('user_id', user);
      formData.append('org_id', org);

      const response = await axios.post(
        `http://localhost:8000/integrations/hubspot/credentials`, //getting the appropriate credentials
        formData
      );
      const credentials = response.data;

      if (credentials) {
        setIsConnecting(false);
        setIsConnected(true);
        setIntegrationParams(prev => ({
          ...prev,
          credentials: credentials,
          type: 'HubSpot',
        }));
      } else {
        setIsConnecting(false);
      }
    } catch (e) {
      setIsConnecting(false);
      alert(e?.response?.data?.detail);
    }
  };

  useEffect(() => {
    setIsConnected(integrationParams?.credentials ? true : false);
  }, []);

  return (
    <Box sx={{ mt: 3 }}>
      <Typography
        variant="subtitle2"
        sx={{
          color: '#b0b0b0',
          fontWeight: 500,
          fontSize: '13px',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          mb: 2,
        }}
      >
        HubSpot Connection
      </Typography>

      {isConnecting && <LinearProgress sx={{ mb: 1 }} />} 

      <Box display="flex" alignItems="center" justifyContent="center">
        <StyledButton
          onClick={isConnected ? () => {} : handleConnectClick}
          disabled={isConnecting || isConnected}
          className={isConnected ? 'connected' : ''}
        >
          {isConnected
            ? 'HubSpot Connected'
            : isConnecting
            ? (
              <Box display="flex" alignItems="center" gap={1}>
                <CircularProgress size={16} sx={{ color: '#e5e5e5' }} />
                Connecting...
              </Box>
            )
            : 'Connect to HubSpot'}
        </StyledButton>
      </Box>
    </Box>
  );
};
