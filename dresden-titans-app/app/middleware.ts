import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isProtectedRoute = createRouteMatcher([
  '/dashboard(.*)',
  '/drills(.*)',
  '/player-dev(.*)',
  '/plans(.*)',
  '/admin(.*)' // FIX #4: Admin-Bereich → nicht eingeloggte User landen im Login statt auf der 404
])

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    // FIX #4: protect() leitet sauber zum SignIn um (mit redirectBack).
    // throw new Error hätte einen 500er produziert.
    await auth.protect()
  }
})

export const config = {
  matcher: [
    '/((?!.*\\..*|_next).*)',
    '/',
    '/(api|trpc)(.*)'
  ]
}