import { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  Card,
  CardContent,
  CardHeader,
  Collapse,
  IconButton,
  Divider,
  Chip,
  Grid,
  CircularProgress,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { ExpandMore, ExpandLess, Description, TableChart, Business, OpenInNew } from '@mui/icons-material';
import axios from 'axios';

// mapping integration types -> backend endpoint
const endpointMapping = {
  'Notion': 'notion',
  'Airtable': 'airtable',
  'HubSpot': 'hubspot',
};

// custom styled input (dark theme vibes)
const StyledTextField = styled(TextField)(() => ({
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
    '&.Mui-focused': {
      color: '#e5e5e5',
    },
  },
  '& .MuiOutlinedInput-input': {
    padding: '10px 12px',
  },
}));

// button styling so it doesn’t look default MUI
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
}));

// card styling used across renderers
const DataCard = styled(Card)(() => ({
  marginBottom: '12px',
  backgroundColor: '#1a1a1a',
  border: '1px solid #333',
  borderRadius: '8px',
  '&:hover': {
    borderColor: '#555',
    backgroundColor: '#1f1f1f',
  },
  transition: 'all 0.2s ease',
}));

const StyledCardHeader = styled(CardHeader)(() => ({
  padding: '16px 20px 8px 20px',
  '& .MuiCardHeader-title': {
    fontSize: '15px',
    color: '#e5e5e5',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  '& .MuiCardHeader-subheader': {
    fontSize: '13px',
    color: '#9ca3af',
    marginTop: '4px',
  },
}));

// little box to show properties neatly
const PropertyBox = styled(Box)(() => ({
  backgroundColor: '#0f0f0f',
  border: '1px solid #333',
  borderRadius: '6px',
  padding: '12px',
  marginBottom: '8px',
}));

// -------------------- NOTION RENDERER --------------------
const NotionPageRenderer = ({ item }) => {
  const [expanded, setExpanded] = useState(false);

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <DataCard>
      <StyledCardHeader
        avatar={<Description sx={{ color: '#6b7280', fontSize: 20 }} />}
        // page title with open-in-new button
        title={
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <Box>
              {item.name || 'Untitled Page'}
            </Box>
            {item.url && (
              <IconButton
                size="small"
                sx={{ color: '#9ca3af' }}
                onClick={(e) => {
                  e.stopPropagation();
                  window.open(item.url, '_blank');
                }}
              >
                <OpenInNew fontSize="small" />
              </IconButton>
            )}
          </Box>
        }
        subheader={`Page • Created: ${formatDate(item.created)}`}
        action={
          <IconButton
            onClick={() => setExpanded(!expanded)}
            sx={{
              color: '#9ca3af',
              transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.3s ease'
            }}
          >
            <ExpandMore />
          </IconButton>
        }
      />
      <Collapse in={expanded}>
        <CardContent sx={{ pt: 0, px: 3, pb: 2 }}>
          <Divider sx={{ mb: 2, borderColor: '#333' }} />

          {/* Page details */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" sx={{ color: '#9ca3af', fontWeight: 600 }}>
              Page Details
            </Typography>
            <PropertyBox>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="caption" sx={{ color: '#9ca3af', display: 'block' }}>
                    Page ID:
                  </Typography>
                  <Typography variant="body2" sx={{
                    color: '#e5e5e5',
                    fontFamily: 'monospace',
                    fontSize: '12px',
                    wordBreak: 'break-all'
                  }}>
                    {item.id}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="caption" sx={{ color: '#9ca3af', display: 'block' }}>
                    Type:
                  </Typography>
                  <Chip
                    label={item.type || 'page'}
                    size="small"
                    sx={{
                      backgroundColor: '#2a2a2a',
                      color: '#e5e5e5',
                      fontSize: '11px',
                      height: '20px'
                    }}
                  />
                </Grid>
              </Grid>
            </PropertyBox>
          </Box>

          {/* show first 6 properties max */}
          {item.properties && Object.keys(item.properties).length > 0 && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="caption" sx={{ color: '#9ca3af', fontWeight: 600, display: 'block', mb: 1 }}>
                Page Properties ({Object.keys(item.properties).length})
              </Typography>
              <Grid container spacing={1}>
                {Object.entries(item.properties)
                  .slice(0, 6)
                  .map(([key, value]) => (
                    <Grid item xs={12} sm={6} key={key}>
                      <PropertyBox>
                        <Typography variant="caption" sx={{
                          color: '#9ca3af',
                          fontWeight: 600,
                          display: 'block'
                        }}>
                          {key}:
                        </Typography>
                        <Typography variant="body2" sx={{
                          color: '#e5e5e5',
                          mt: 0.5,
                          fontSize: '13px'
                        }}>
                          {typeof value === 'object'
                            ? JSON.stringify(value).substring(0, 100) + (JSON.stringify(value).length > 100 ? '...' : '')
                            : String(value).substring(0, 100) + (String(value).length > 100 ? '...' : '')
                          }
                        </Typography>
                      </PropertyBox>
                    </Grid>
                  ))}
                {Object.keys(item.properties).length > 6 && (
                  <Grid item xs={12}>
                    <Typography variant="caption" sx={{ color: '#9ca3af', fontStyle: 'italic' }}>
                      +{Object.keys(item.properties).length - 6} more properties...
                    </Typography>
                  </Grid>
                )}
              </Grid>
            </Box>
          )}

          {/* page content */}
          {item.content && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="caption" sx={{ color: '#9ca3af', fontWeight: 600, display: 'block', mb: 1 }}>
                Page Content
              </Typography>
              <Box sx={{
                backgroundColor: '#0a0a0a',
                border: '1px solid #333',
                borderRadius: '6px',
                padding: 2,
                maxHeight: '200px',
                overflow: 'auto',
                '&::-webkit-scrollbar': {
                  width: '6px',
                },
                '&::-webkit-scrollbar-track': {
                  backgroundColor: '#1a1a1a',
                },
                '&::-webkit-scrollbar-thumb': {
                  backgroundColor: '#444',
                  borderRadius: '3px',
                },
              }}>
                <pre style={{
                  whiteSpace: 'pre-wrap',
                  margin: 0,
                  fontSize: '12px',
                  color: '#cccccc',
                  fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Monaco, Menlo, monospace'
                }}>
                  {typeof item.content === 'string' ? item.content : JSON.stringify(item.content, null, 2)}
                </pre>
              </Box>
            </Box>
          )}
        </CardContent>
      </Collapse>
    </DataCard>
  );
};

// -------------------- AIRTABLE RENDERER --------------------
const AirtableRecordRenderer = ({ item }) => {
  const [expanded, setExpanded] = useState(false);

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <DataCard>
      <StyledCardHeader
        avatar={<TableChart sx={{ color: '#6b7280', fontSize: 20 }} />}
        title={item.name || item.fields?.Name || 'Airtable Record'}
        subheader={`Record • Table: ${item.table || 'Unknown'} • Created: ${formatDate(item.created)}`}
        action={
          <IconButton
            onClick={() => setExpanded(!expanded)}
            sx={{
              color: '#9ca3af',
              transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.3s ease'
            }}
          >
            <ExpandMore />
          </IconButton>
        }
      />
      <Collapse in={expanded}>
        <CardContent sx={{ pt: 0, px: 3, pb: 2 }}>
          <Divider sx={{ mb: 2, borderColor: '#333' }} />
          <Box sx={{ color: '#e5e5e5' }}>
            <Typography variant="body2" sx={{ mb: 2, color: '#9ca3af', fontFamily: 'monospace', fontSize: '12px' }}>
              Record ID: {item.id}
            </Typography>
            {/* loop fields */}
            {item.fields && (
              <Box>
                <Typography variant="caption" sx={{ color: '#9ca3af', mb: 1, display: 'block', fontWeight: 600 }}>
                  Fields ({Object.keys(item.fields).length}):
                </Typography>
                <Grid container spacing={2}>
                  {Object.entries(item.fields).map(([fieldName, fieldValue]) => (
                    <Grid item xs={12} sm={6} key={fieldName}>
                      <PropertyBox>
                        <Typography variant="caption" sx={{ color: '#9ca3af', fontWeight: 600 }}>
                          {fieldName}:
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#e5e5e5', mt: 0.5, fontSize: '13px' }}>
                          {Array.isArray(fieldValue) ? fieldValue.join(', ') : String(fieldValue)}
                        </Typography>
                      </PropertyBox>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            )}
          </Box>
        </CardContent>
      </Collapse>
    </DataCard>
  );
};

// -------------------- HUBSPOT RENDERER --------------------
const HubSpotItemRenderer = ({ item }) => {
  const [expanded, setExpanded] = useState(false);

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <DataCard>
      <StyledCardHeader
        avatar={<Business sx={{ color: '#6b7280', fontSize: 20 }} />}
        title={item.name || item.properties?.firstname || item.properties?.company || 'HubSpot Item'}
        subheader={`${item.type || 'Contact'} • Created: ${formatDate(item.created)}`}
        action={
          <IconButton
            onClick={() => setExpanded(!expanded)}
            sx={{
              color: '#9ca3af',
              transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.3s ease'
            }}
          >
            <ExpandMore />
          </IconButton>
        }
      />
      <Collapse in={expanded}>
        <CardContent sx={{ pt: 0, px: 3, pb: 2 }}>
          <Divider sx={{ mb: 2, borderColor: '#333' }} />
          <Box sx={{ color: '#e5e5e5' }}>
            <Typography variant="body2" sx={{ mb: 2, color: '#9ca3af', fontFamily: 'monospace', fontSize: '12px' }}>
              HubSpot ID: {item.id}
            </Typography>
            {/* show up to 8 props */}
            {item.properties && (
              <Box>
                <Typography variant="caption" sx={{ color: '#9ca3af', mb: 1, display: 'block', fontWeight: 600 }}>
                  Properties:
                </Typography>
                <Grid container spacing={2}>
                  {Object.entries(item.properties)
                    .filter(([key, value]) => value && key !== 'hs_object_id')
                    .slice(0, 8)
                    .map(([propName, propValue]) => (
                      <Grid item xs={12} sm={6} key={propName}>
                        <PropertyBox>
                          <Typography variant="caption" sx={{
                            color: '#9ca3af',
                            fontWeight: 600,
                            textTransform: 'capitalize'
                          }}>
                            {propName.replace(/_/g, ' ')}:
                          </Typography>
                          <Typography variant="body2" sx={{ color: '#e5e5e5', mt: 0.5, fontSize: '13px' }}>
                            {String(propValue).substring(0, 100)}
                            {String(propValue).length > 100 ? '...' : ''}
                          </Typography>
                        </PropertyBox>
                      </Grid>
                    ))}
                </Grid>
              </Box>
            )}
          </Box>
        </CardContent>
      </Collapse>
    </DataCard>
  );
};

// -------------------- MAIN RENDERER --------------------
const DataRenderer = ({ data, integrationType }) => {
  if (!data || !data.items || !Array.isArray(data.items)) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography variant="body2" sx={{ color: '#9ca3af' }}>
          No data available to display
        </Typography>
      </Box>
    );
  }

  // switch which renderer based on type
  const renderItem = (item, index) => {
    switch (integrationType) {
      case 'Notion':
        return <NotionPageRenderer key={item.id || index} item={item} />;
      case 'Airtable':
        return <AirtableRecordRenderer key={item.id || index} item={item} />;
      case 'HubSpot':
        return <HubSpotItemRenderer key={item.id || index} item={item} />;
      default:
        return (
          <DataCard key={item.id || index}>
            <CardContent>
              <pre style={{ color: '#e5e5e5', fontSize: '12px', margin: 0 }}>
                {JSON.stringify(item, null, 2)}
              </pre>
            </CardContent>
          </DataCard>
        );
    }
  };

  return (
    <Box sx={{ mt: 3 }}>
      {/* header with count */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h6" sx={{ color: '#e5e5e5', fontWeight: 600 }}>
          {integrationType} Data
        </Typography>
        <Chip
          label={`${data.count || data.items.length} items`}
          sx={{
            backgroundColor: '#2a2a2a',
            color: '#9ca3af',
            fontSize: '12px',
            height: '24px'
          }}
        />
      </Box>

      {/* scroll container */}
      <Box sx={{
        maxHeight: '600px',
        overflow: 'auto',
        pr: 1,
        '&::-webkit-scrollbar': {
          width: '8px',
        },
        '&::-webkit-scrollbar-track': {
          backgroundColor: '#1a1a1a',
          borderRadius: '4px',
        },
        '&::-webkit-scrollbar-thumb': {
          backgroundColor: '#444',
          borderRadius: '4px',
        },
        '&::-webkit-scrollbar-thumb:hover': {
          backgroundColor: '#555',
        },
      }}>
        {data.items.map(renderItem)}
      </Box>
    </Box>
  );
};

// Main DataForm Component
export const DataForm = ({ integrationType, credentials }) => {
  const [loadedData, setLoadedData] = useState(null);
  const [loading, setLoading] = useState(false);

  const endpoint = endpointMapping[integrationType];

  const handleLoad = async () => {
    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('credentials', JSON.stringify(credentials));

      const response = await axios.post(
        `http://localhost:8000/integrations/${endpoint}/load`, 
        formData
      );

      const data = response.data;
      console.log('Loaded data:', data); // Debug log
      setLoadedData(data);
    } catch (e) {
      console.error('Error loading data:', e);
      alert(e?.response?.data?.detail || 'An error occurred while loading data');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 0 }}>
      <Typography variant="h6" sx={{ color: '#e5e5e5', mb: 3, fontWeight: 600 }}>
        Data Loader
      </Typography>
      
      <Box sx={{ mb: 3, display: 'flex', gap: 2 }}>
        <StyledButton 
          onClick={handleLoad} 
          disabled={loading || !credentials}
          sx={{ 
            minWidth: '120px',
            ...(loading && { opacity: 0.7 })
          }}
        >
          {loading ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CircularProgress size={16} sx={{ color: '#e5e5e5' }} />
              Loading...
            </Box>
          ) : (
            'Load Data'
          )}
        </StyledButton>
        
        {loadedData && (
          <StyledButton 
            onClick={() => setLoadedData(null)}
            sx={{ 
              backgroundColor: '#333',
              '&:hover': {
                backgroundColor: '#444',
              }
            }}
          >
            Clear Data
          </StyledButton>
        )}
      </Box>

      {loadedData && (
        <DataRenderer 
          data={loadedData} 
          integrationType={integrationType} 
        />
      )}
    </Box>
  );
};
