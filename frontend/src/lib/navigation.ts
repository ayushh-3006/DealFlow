export interface LogoNavigationState {
  isLoaded: boolean;
  isSignedIn: boolean;
  hrefOverride?: string;
}

/**
 * Resolves the DealFlow logo target destination without flashing an incorrect route during auth load.
 * Returns null while Clerk authentication state is still loading (unless an explicit override is set).
 */
export function resolveLogoDestination({
  isLoaded,
  isSignedIn,
  hrefOverride,
}: LogoNavigationState): string | null {
  if (hrefOverride) {
    return hrefOverride;
  }
  if (!isLoaded) {
    return null;
  }
  return isSignedIn ? "/dashboard" : "/";
}
