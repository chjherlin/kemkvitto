/** Public files in /public must skip the login redirect. Mail clients fetch the logo signed out. */
export const MIDDLEWARE_MATCHER =
  "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|opengraph-image|twitter-image|apple-icon|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)";

export function middlewareMatches(pathname: string): boolean {
  return new RegExp(`^${MIDDLEWARE_MATCHER}$`).test(pathname);
}
