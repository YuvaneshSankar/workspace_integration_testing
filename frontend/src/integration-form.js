import { useState } from 'react';
import {
    Box,
    Autocomplete,
    TextField,
    Typography,
    Paper,
    Divider,
    Fade,
    Chip,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { AirtableIntegration } from './integrations/airtable';
import { NotionIntegration } from './integrations/notion';
import { HubSpotIntegration } from './integrations/hubspot';
import { DataForm } from './data-form';

// map of integrations so I can easily add new ones later without touching much code
const integrationMapping = {
    'Notion': NotionIntegration,
    'Airtable': AirtableIntegration,
    'HubSpot': HubSpotIntegration,
};

// styled container for the full page (dark mode vibes)
const StyledContainer = styled(Box)(() => ({
    minHeight: '100vh',
    backgroundColor: '#191919',
    padding: '2rem',
    fontFamily:
        '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
    color: '#e5e5e5',
}));

// card-like wrapper where the form lives
const StyledPaper = styled(Paper)(() => ({
    backgroundColor: '#202020',
    border: '1px solid #2a2a2a',
    borderRadius: '12px',
    padding: '2rem',
    maxWidth: '700px',
    width: '100%',
    boxShadow: 'none',
    transition: 'all 0.3s ease',
    '&:hover': {
        borderColor: '#3a3a3a',
    },
}));

// custom input fields, keeping consistent dark styling
const StyledTextField = styled(TextField)(() => ({
    '& .MuiOutlinedInput-root': {
        borderRadius: '6px',
        backgroundColor: '#1a1a1a',
        border: '1px solid #333',
        fontSize: '14px',
        color: '#e5e5e5',
        transition: 'all 0.2s ease-in-out',
        '&:hover': {
            borderColor: '#555',
        },
        '&.Mui-focused': {
            borderColor: '#777',
            boxShadow: '0 0 0 1px #777',
        },
        '& fieldset': {
            border: 'none',
        },
    },
    '& .MuiInputLabel-root': {
        color: '#9ca3af',
        fontSize: '14px',
        '&.Mui-focused': {
            color: '#e5e5e5',
        },
    },
    '& .MuiOutlinedInput-input': {
        padding: '10px 12px',
    },
}));

// autocomplete dropdown for integration type selector
const StyledAutocomplete = styled(Autocomplete)(() => ({
    '& .MuiOutlinedInput-root': {
        borderRadius: '6px',
        backgroundColor: '#1a1a1a',
        border: '1px solid #333',
        fontSize: '14px',
        color: '#e5e5e5',
        '&:hover': {
            borderColor: '#555',
        },
        '&.Mui-focused': {
            borderColor: '#777',
            boxShadow: '0 0 0 1px #777',
        },
        '& fieldset': {
            border: 'none',
        },
    },
    '& .MuiInputLabel-root': {
        color: '#9ca3af',
        fontSize: '14px',
    },
    // dropdown menu styling (dark mode menu)
    '& .MuiAutocomplete-paper': {
        backgroundColor: '#202020',
        color: '#e5e5e5',
        border: '1px solid #333',
        marginTop: '4px',
    },
    '& .MuiAutocomplete-option': {
        fontSize: '14px',
        padding: '8px 12px',
        '&:hover': {
            backgroundColor: '#2a2a2a',
        },
        '&[aria-selected="true"]': {
            backgroundColor: '#333',
        },
    },
}));

// section headers
const SectionTitle = styled(Typography)(() => ({
    fontSize: '22px',
    fontWeight: 600,
    color: '#f5f5f5',
    marginBottom: '8px',
    letterSpacing: '-0.01em',
}));

const SectionSubtitle = styled(Typography)(() => ({
    fontSize: '14px',
    color: '#a1a1a1',
    marginBottom: '20px',
    lineHeight: 1.5,
}));

const StyledDivider = styled(Divider)(() => ({
    margin: '28px 0',
    borderColor: '#2a2a2a',
}));

// wrapper box for when integration config shows up
const IntegrationSection = styled(Box)(() => ({
    marginTop: '28px',
    padding: '24px',
    backgroundColor: '#1c1c1c',
    border: '1px solid #2a2a2a',
    borderRadius: '8px',
    transition: 'all 0.3s ease',
    '& > *:first-of-type': {
        marginTop: 4,
    },
    '& > *:last-of-type': {
        marginBottom: 4,
    },
}));

// little badge thing that says status like "Active"
const StatusChip = styled(Chip)(() => ({
    backgroundColor: '#333',
    color: '#e5e5e5',
    fontSize: '12px',
    fontWeight: 500,
    height: '22px',
    '& .MuiChip-label': {
        paddingLeft: '8px',
        paddingRight: '8px',
    },
}));

export const IntegrationForm = () => {
    const [integrationParams, setIntegrationParams] = useState({}); // stores creds + config
    const [user, setUser] = useState('TestUser'); // quick user input
    const [org, setOrg] = useState('TestOrg'); // quick org input
    const [currType, setCurrType] = useState(null); // what integration is currently selected
    const [visibleType, setVisibleType] = useState(null); // what’s actually showing (for fade)

    const CurrIntegration = integrationMapping[visibleType]; // dynamic component based on selection

    const handleIntegrationChange = (e, value) => {
        if (value === currType) return;

        // fade out current integration first
        setVisibleType(null);
        setIntegrationParams({}); // reset params for fresh integration setup
        setTimeout(() => {
            setCurrType(value);
            setVisibleType(value); // then fade new one in
        }, 300); // timeout matches Fade animation duration
    };

    return (
        <StyledContainer>
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
                <StyledPaper elevation={0}>
                    {/* top header text */}
                    <Box mb={4}>
                        <SectionTitle>Integration Setup</SectionTitle>
                        <SectionSubtitle>
                            Configure your integration settings to connect with external services
                        </SectionSubtitle>
                    </Box>

                    {/* main form */}
                    <Box display="flex" flexDirection="column" gap={3}>
                        {/* basic info inputs */}
                        <Box>
                            <Typography
                                variant="subtitle2"
                                sx={{
                                    color: '#b0b0b0',
                                    fontWeight: 500,
                                    mb: 1,
                                    fontSize: '13px',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                }}
                            >
                                Basic Configuration
                            </Typography>
                            <Box display="flex" flexDirection="column" gap={2}>
                                <StyledTextField
                                    label="User"
                                    value={user}
                                    onChange={(e) => setUser(e.target.value)}
                                    fullWidth
                                    size="small"
                                />
                                <StyledTextField
                                    label="Organization"
                                    value={org}
                                    onChange={(e) => setOrg(e.target.value)}
                                    fullWidth
                                    size="small"
                                />
                            </Box>
                        </Box>

                        <StyledDivider />

                        {/* integration type dropdown */}
                        <Box>
                            <Typography
                                variant="subtitle2"
                                sx={{
                                    color: '#b0b0b0',
                                    fontWeight: 500,
                                    mb: 1,
                                    fontSize: '13px',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                }}
                            >
                                Integration Type
                            </Typography>
                            <StyledAutocomplete
                                id="integration-type"
                                options={Object.keys(integrationMapping)}
                                fullWidth
                                size="small"
                                renderInput={(params) => (
                                    <TextField {...params} label="Select integration" />
                                )}
                                onChange={handleIntegrationChange} // triggers fade + swap logic
                            />
                        </Box>

                        {/* integration-specific form (Notion/Airtable/etc) */}
                        {visibleType && (
                            <Fade in={Boolean(visibleType)} timeout={500}>
                                <IntegrationSection>
                                    <Box display="flex" alignItems="center" gap={2} mb={2}>
                                        <Typography
                                            variant="h6"
                                            sx={{
                                                fontSize: '16px',
                                                fontWeight: 600,
                                                color: '#e5e5e5',
                                            }}
                                        >
                                            {visibleType} Configuration
                                        </Typography>
                                        <StatusChip label="Active" size="small" />
                                    </Box>
                                    <CurrIntegration
                                        user={user}
                                        org={org}
                                        integrationParams={integrationParams}
                                        setIntegrationParams={setIntegrationParams}
                                    />
                                </IntegrationSection>
                            </Fade>
                        )}

                        {/* second form shows up only after credentials are filled */}
                        {integrationParams?.credentials && (
                            <Fade in={Boolean(integrationParams?.credentials)} timeout={500}>
                                <IntegrationSection>
                                    <Typography
                                        variant="h6"
                                        sx={{
                                            fontSize: '16px',
                                            fontWeight: 600,
                                            color: '#e5e5e5',
                                            mb: 2,
                                        }}
                                    >
                                        Data Configuration
                                    </Typography>
                                    <DataForm
                                        integrationType={integrationParams?.type}
                                        credentials={integrationParams?.credentials}
                                    />
                                </IntegrationSection>
                            </Fade>
                        )}
                    </Box>
                </StyledPaper>
            </Box>
        </StyledContainer>
    );
};
