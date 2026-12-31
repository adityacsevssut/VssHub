export const POLICY_PAGES = [
  {
    slug: 'terms-and-conditions',
    title: 'Terms and Conditions',
  },
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
  },
  {
    slug: 'refund-policy',
    title: 'Refund Policy',
  },
  {
    slug: 'reward-policy',
    title: 'Reward Policy',
  },
];

export function getPolicyBySlug(slug) {
  return POLICY_PAGES.find((item) => item.slug === slug) || null;
}
