// Campaign labels leave the landing page intact. Booking and search links take precedence.
export function hasNavigationQuery(search) {
  const params = new URLSearchParams(search);
  return [...params.keys()].some(key => !key.startsWith('utm_') && key !== 'fbclid' && key !== 'gclid');
}
