import { LOCAL_ENV } from './environment.local'

export const COMMON_ENV = {
  ...LOCAL_ENV,
  PURCHASE_SESSION_FLOW_ENABLED: true,
}
