// Replace with the exact LinkedIn profile address, e.g. https://www.linkedin.com/in/your-profile
export const LINKEDIN_URL = 'https://www.linkedin.com/search/results/people/?keywords=Taye%20Animaw'

export default function PoweredBy({ className = '' }) {
  return (
    <p className={'powered ' + className}>
      Powered by{' '}
      <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" aria-label="Powered by Taye Animaw (opens LinkedIn profile)">Taye Animaw</a>
    </p>
  )
}
