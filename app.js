
(async function () {
  // Mencegah aplikasi berjalan dua kali
  if (window.__portfolioAppStarted) return;
  window.__portfolioAppStarted = true;

  const main = document.querySelector('main');

  // ==========================================
  // 1. PENGAMAN TAMPILAN DAN ANIMASI REVEAL
  // ==========================================

  function activateReveal() {
    if (!main) return;

    const elements = main.querySelectorAll('.reveal');

    // Pastikan semua konten langsung terlihat
    elements.forEach(el => {
      el.classList.add('visible');
    });

    // Aktifkan observer untuk elemen berikutnya
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.05 });

      elements.forEach(el => observer.observe(el));
    }
  }

  activateReveal();

  if (!main) {
    console.warn('Elemen main tidak ditemukan.');
    return;
  }

  // ==========================================
  // 2. PERIKSA KONFIGURASI SUPABASE
  // ==========================================

  const url = window.SUPABASE_URL;
  const key = window.SUPABASE_ANON_KEY;

  if (!url || !key) {
    console.warn('Konfigurasi Supabase belum tersedia.');
    return;
  }

  try {
    const { createClient } = await import(
      'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'
    );

    const supabase = createClient(url, key);

    // ==========================================
    // 3. AMBIL FOTO DARI DATABASE
    // ==========================================

    const { data: photos, error } = await supabase
      .from('portfolio_photos')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Tidak ada foto? Website tetap berjalan normal.
    if (!photos || photos.length === 0) {
      console.log('Belum ada foto tambahan.');
      return;
    }

    // Hapus foto dinamis lama agar tidak duplikat
    main.querySelectorAll('[data-dynamic-photo="true"]')
      .forEach(el => el.remove());

    // ==========================================
    // 4. PENGATURAN KATEGORI FOTO
    // ==========================================

    const categorySettings = {
      about: {
        title: 'Foto Tentang Saya',
        target: '#about'
      },
      projects: {
        title: 'Dokumentasi Proyek',
        target: '#work'
      },
      certificates: {
        title: 'Sertifikat & Penghargaan',
        target: '#education'
      },
      new_section: {
        title: 'Foto Tambahan',
        target: '#moments'
      },
      other: {
        title: 'Dokumentasi Lainnya',
        target: '#moments'
      }
    };

    // ==========================================
    // 5. FOTO GALLERY
    // Masuk ke kolase Beyond the Desk
    // ==========================================

    const gallerySide = main.querySelector(
      '#moments .gallery-side'
    );

    const galleryPhotos = photos.filter(
      photo => photo.category === 'gallery'
    );

    if (gallerySide) {
      galleryPhotos.forEach(photo => {
        if (!photo.image_url) return;

        let parsed;

        try {
          parsed = new URL(photo.image_url);
        } catch {
          return;
        }

        if (!['http:', 'https:'].includes(parsed.protocol)) {
          return;
        }

        const card = document.createElement('div');
        card.className = 'gallery reveal';
        card.dataset.dynamicPhoto = 'true';

        const img = document.createElement('img');
        img.src = photo.image_url;
        img.alt = photo.title || 'Foto dokumentasi';
        img.loading = 'lazy';

        card.appendChild(img);

        if (photo.title) {
          const caption = document.createElement('p');
          caption.textContent = photo.title;
          card.appendChild(caption);
        }

        gallerySide.appendChild(card);
      });
    } else if (galleryPhotos.length) {
      console.warn('Kolase Gallery tidak ditemukan.');
    }

    // ==========================================
    // 6. KELOMPOKKAN FOTO BERDASARKAN KATEGORI
    // ==========================================

    const grouped = new Map();

    photos.forEach(photo => {
      if (
        photo.category === 'gallery' ||
        !categorySettings[photo.category]
      ) {
        return;
      }

      if (!grouped.has(photo.category)) {
        grouped.set(photo.category, []);
      }

      grouped.get(photo.category).push(photo);
    });

    // ==========================================
    // 7. BUAT BAGIAN FOTO TAMBAHAN
    // ==========================================

    grouped.forEach((items, category) => {
      const setting = categorySettings[category];
      const target = main.querySelector(setting.target);

      if (!target) {
        console.warn(
          'Lokasi kategori tidak ditemukan:',
          setting.target
        );
        return;
      }

      const section = document.createElement('section');
      section.className = 'dynamic-photo-section';
      section.dataset.dynamicPhoto = 'true';
      section.style.padding = '35px 6%';

      const heading = document.createElement('h2');
      heading.textContent = setting.title;
      section.appendChild(heading);

      const grid = document.createElement('div');
      grid.style.display = 'grid';
      grid.style.gridTemplateColumns =
        'repeat(auto-fit, minmax(200px, 1fr))';
      grid.style.gap = '18px';

      items.forEach(photo => {
        if (!photo.image_url) return;

        let parsed;

        try {
          parsed = new URL(photo.image_url);
        } catch {
          return;
        }

        if (!['http:', 'https:'].includes(parsed.protocol)) {
          return;
        }

        const card = document.createElement('article');
        card.style.overflow = 'hidden';
        card.style.borderRadius = '15px';
        card.style.background = 'var(--card-bg, #fff)';

        const img = document.createElement('img');
        img.src = photo.image_url;
        img.alt = photo.title || 'Foto portofolio';
        img.loading = 'lazy';
        img.style.width = '100%';
        img.style.height = 'auto';
        img.style.maxHeight = '500px';
        img.style.objectFit = 'contain';
        img.style.display = 'block';
        img.style.background = '#fff';

        card.appendChild(img);

        if (photo.title || photo.description) {
          const info = document.createElement('div');
          info.style.padding = '14px';

          if (photo.title) {
            const title = document.createElement('h3');
            title.textContent = photo.title;
            info.appendChild(title);
          }

          if (photo.description) {
            const desc = document.createElement('p');
            desc.textContent = photo.description;
            info.appendChild(desc);
          }

          card.appendChild(info);
        }

        grid.appendChild(card);
      });

      if (grid.children.length > 0) {
        section.appendChild(grid);
        target.after(section);
      }
    });

    // Aktifkan reveal untuk foto yang baru ditambahkan
    activateReveal();

    console.log('Foto portofolio berhasil dimuat.');

  } catch (error) {
    console.error('Portfolio gagal dimuat:', error);

    // Pastikan konten utama tetap terlihat
    activateReveal();

    window.__portfolioAppStarted = false;
  }
})();
