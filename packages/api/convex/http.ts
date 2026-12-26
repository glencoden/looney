import { httpRouter } from 'convex/server'
import { authComponent, createAuth } from './auth'
import { ingest } from './chat/ingest'
import {
    grantTestIdentityRole,
    purgeTestIdentity,
    readTestIdentityMail,
    takeTestIdentityCode,
} from './identity/testIdentityRoutes'

const http = httpRouter()

authComponent.registerRoutes(http, createAuth)

http.route({ path: '/chat/ingest', method: 'POST', handler: ingest })

http.route({
    path: '/e2e/otp',
    method: 'POST',
    handler: takeTestIdentityCode,
})

http.route({
    path: '/e2e/purge',
    method: 'POST',
    handler: purgeTestIdentity,
})

http.route({
    path: '/e2e/mail',
    method: 'POST',
    handler: readTestIdentityMail,
})

http.route({
    path: '/e2e/role',
    method: 'POST',
    handler: grantTestIdentityRole,
})

export default http
