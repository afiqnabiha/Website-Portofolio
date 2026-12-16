(async function () {
  const url = window.SUPABASE_URL;
  const key = window.SUPABASE_ANON_KEY;
  if (!url || !key || url.includes('PASTE_') || key.includes('PASTE_')) return;
  try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    const supabase = createClient(url, key);
    const { data, error } = await supabase.from('site_content').select('content_html').eq('id', 'main').maybeSingle();
    if (error) throw error;
    if (data?.content_html) {
      const main = document.querySelector('main');
      if (main) {
        main.innerHTML = data.content_html;
        // Re-initialize reveal animations and project filters for content loaded from the database.
        const observer = new IntersectionObserver(entries => entries.forEach(entry => {
          if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
        }), { threshold: .12 });
        main.querySelectorAll('.reveal').forEach(el => observer.observe(el));
        main.querySelectorAll('.filter').forEach(btn => btn.addEventListener('click', () => {
          main.querySelectorAll('.filter').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          const filter = btn.dataset.filter;
          main.querySelectorAll('.project').forEach(card => {
            card.style.display = filter === 'all' || (card.dataset.category || '').split(' ').includes(filter) ? 'block' : 'none';
          });
        }));
      }
    }
  } catch (e) {
    console.warn('Konten cloud belum dapat dimuat; website menampilkan konten lokal.', e.message);
  }
})();
