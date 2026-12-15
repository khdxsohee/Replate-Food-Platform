fetch('/api/stats/public')
  .then(r => r.json())
  .then(s => {
    document.getElementById('stat-kg').textContent = Math.round(s.kg || 0);
    document.getElementById('stat-open').textContent = s.open_listings || 0;
    document.getElementById('stat-ngos').textContent = s.partners || 0;
  })
  .catch(() => {});