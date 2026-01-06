/// <reference types="next" />
/// <reference types="next/image-types/global" />
/// <reference types="next/types/global" />

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      DATABASE_URL: string
      REDIS_URL: string
      NEXT_PUBLIC_APP_URL: string
      DOMAIN_NAME: string
      NODE_ENV: string
    }
  }
}

export { }

