function App() {
  return (
    <div
      style={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f5f5f5',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div style={{ textAlign: 'center', maxWidth: '600px', padding: '2rem' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '1rem', color: '#333' }}>
          File Worker Container
        </h1>
        <p style={{ fontSize: '1.125rem', color: '#666', lineHeight: '1.6' }}>
          This container is running inside a Cloudflare Worker with{' '}
          <code
            style={{
              backgroundColor: '#e0e0e0',
              padding: '0.25rem 0.5rem',
              borderRadius: '4px',
            }}
          >
            @cloudflare/sandbox
          </code>
        </p>
        <p style={{ marginTop: '1rem', color: '#888' }}>
          Powered by Vite + React
        </p>
      </div>
    </div>
  );
}

export default App;

