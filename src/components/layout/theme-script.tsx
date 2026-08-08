export function ThemeScript() {
  const code = `
    try {
      const saved = localStorage.getItem('lumina-theme') || 'dark';
      const dark = saved !== 'light';
      document.documentElement.classList.toggle('dark', dark);
    } catch (_) {}
  `;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
