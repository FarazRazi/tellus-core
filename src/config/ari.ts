// Note: ari-client library may not have complete TypeScript support
// This is a placeholder configuration module for Asterisk ARI integration

export interface ARIConfig {
  host: string;
  port: number;
  username: string;
  password: string;
}

const getARIConfig = (): ARIConfig => {
  return {
    host: process.env.ASTERISK_HOST || 'localhost',
    port: parseInt(process.env.ASTERISK_PORT || '8088', 10),
    username: process.env.ASTERISK_ARI_USER || 'asterisk',
    password: process.env.ASTERISK_ARI_PASS || 'asterisk',
  };
};

export interface AsteriskARI {
  baseUrl: string;
  username: string;
  password: string;
}

export const initializeARI = async (): Promise<AsteriskARI> => {
  const config = getARIConfig();
  
  const ari: AsteriskARI = {
    baseUrl: `http://${config.host}:${config.port}/ari`,
    username: config.username,
    password: config.password,
  };

  try {
    // Test connection by fetching API docs
    const response = await fetch(`${ari.baseUrl}/api-docs/resources.json`, {
      headers: {
        Authorization: `Basic ${Buffer.from(`${ari.username}:${ari.password}`).toString('base64')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`ARI connection failed with status ${response.status}`);
    }

    console.log('✓ Asterisk ARI connected');
    return ari;
  } catch (error) {
    console.error('Failed to connect to Asterisk ARI:', error);
    throw error;
  }
};

let ariInstance: AsteriskARI | null = null;

export const getARI = (): AsteriskARI => {
  if (!ariInstance) {
    throw new Error('ARI not initialized. Call initializeARI first.');
  }
  return ariInstance;
};

export const setARIInstance = (instance: AsteriskARI): void => {
  ariInstance = instance;
};
