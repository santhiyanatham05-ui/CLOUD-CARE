// Supabase JS is loaded from the CDN in index.html. Keep its window.supabase
// namespace intact; js/db-service.js owns client initialization.
if (!window.supabase || typeof window.supabase.createClient !== 'function') {
  console.error('Supabase JS library is unavailable. Check the network connection and CDN script.');
} else {
  console.info('Supabase JS library loaded.');
}
