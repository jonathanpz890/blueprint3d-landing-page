const address = 'support@blueprint-studios.co.il';

export function SupportEmail() {
  return (
    <a href={`mailto:${address}`} dir="ltr" style={{ overflowWrap: 'anywhere' }}>
      {address}
    </a>
  );
}
