interface MedLinkRuntimeConfig {
  production: boolean;
  gatewayUrl: string;
  keycloak: {
    url: string;
    realm: string;
    clientId: string;
  };
}

declare global {
  interface Window {
    __MEDLINK_CONFIG__?: MedLinkRuntimeConfig;
  }
}

const defaultConfig: MedLinkRuntimeConfig = {
  production: false,
  gatewayUrl: 'http://localhost:8876',
  keycloak: {
    url: 'http://localhost:8080',
    realm: 'medilink',
    clientId: 'medilink-angular'
  }
};

export const environment: MedLinkRuntimeConfig =
  window.__MEDLINK_CONFIG__ ?? defaultConfig;
