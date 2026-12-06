export const LINKEDIN_URL = 'https://www.linkedin.com/in/taye-animaw/'

export default function PoweredBy({ className = '' }) {
  return (
    <p className={'powered ' + className}>
      Powered by{' '}
      <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" aria-label="Powered by Taye Animaw (opens LinkedIn profile)">Taye Animaw</a>
    </p>
  )
}
