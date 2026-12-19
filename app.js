
(async function () {
  // Mencegah aplikasi berjalan dua kali
  if (window.__portfolioAppStarted) return;
  window.__portfolioAppStarted = true;

  const main = document.querySelector('main');

  if (!main) {
    console.warn('Elemen main tidak ditemukan.');
    return;
  }

  // ==========================================
  // 1. PENGATURAN TAMPILAN DAN ANIMASI
  // ==========================================

  function activateReveal() {
    if (!main) return;

    const elements = main.querySelectorAll('.reveal');

    elements.forEach(el => {
      el.classList.add('visible');
    });
  }

  // ==========================================
  // 2. FILTER PROYEK
  // ==========================================

  function activateProjectFilters() {
    if (main.dataset.filtersInitialized === 'true') return;

    main.dataset.filtersInitialized = 'true';

    main.addEventListener('click', event => {
      const button = event.target.closest('.filter');

      if (!button || !main.contains(button)) return;

      const filter = button.dataset.filter;

      main.querySelectorAll('.filter').forEach(item => {
        item.classList.remove('active');
      });

      button.classList.add('active');

      main.querySelectorAll('.project').forEach(card => {
        const categories = (card.dataset.category || '').split(/\s+/);

        card.style.display =
          filter === 'all' || categories.includes(filter)
            ? 'block'
            : 'none';
      });
    });
  }

  activateReveal();
  activateProjectFilters();

  // ==========================================
  // 3. PERIKSA KONFIGURASI SUPABASE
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
    // 4. AMBIL KONTEN WEBSITE DARI DATABASE
    // ==========================================

    const {
      data: savedContent,
      error: contentError
    } = await supabase
      .from('site_content')
      .select('content_html')
      .eq('id', 'main')
      .maybeSingle();

    if (contentError) {
      console.warn(
        'Konten website gagal dimuat:',
        contentError.message
      );
    } else if (
      savedContent &&
      typeof savedContent.content_html === 'string' &&
      savedContent.content_html.trim() !== ''
    ) {
      // Tampilkan konten yang telah disimpan melalui Admin
      main.innerHTML = savedContent.content_html;

      console.log('Konten website berhasil dimuat dari Supabase.');

      // Aktifkan kembali fitur setelah HTML diperbarui
      activateReveal();
      activateProjectFilters();
    } else {
      console.log('Belum ada konten tambahan di site_content.');
    }
// ==========================================
    // TOMBOL DOWNLOAD CV DI HERO
    // ==========================================

    const heroCta = main.querySelector('#home .hero-cta');

    if (heroCta && !heroCta.querySelector('[data-cv-button]')) {
      const cvButton = document.createElement('a');

      cvButton.href = './assetss/CV_Muhammad_Afiq_Nabiha.pdf';
      cvButton.className = 'btn secondary';
      cvButton.textContent = 'Download CV ↓';
      cvButton.setAttribute('download', 'CV_Muhammad_Afiq_Nabiha.pdf');
      cvButton.setAttribute('data-cv-button', 'true');

      heroCta.appendChild(cvButton);
    }
    // ==========================================
    // 5. AMBIL FOTO DARI DATABASE
    // ==========================================

    // Hapus foto dinamis lama agar tidak duplikat
    main.querySelectorAll('[data-dynamic-photo="true"]')
      .forEach(el => el.remove());

    const {
      data: photos,
      error: photoError
    } = await supabase
      .from('portfolio_photos')
      .select('*')
      .order('created_at', { ascending: false });

    if (photoError) throw photoError;

    // Tidak ada foto tambahan
    if (!photos || photos.length === 0) {
      activateReveal();
      console.log('Belum ada foto tambahan.');
      return;
    }

    // ==========================================
    // 6. PENGATURAN KATEGORI FOTO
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
    // 7. FOTO GALLERY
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

          caption.className = 'gallery-caption';
          caption.textContent = photo.title;

          card.appendChild(caption);
        }

        gallerySide.appendChild(card);
      });
    }

    // ==========================================
    // 8. KELOMPOKKAN FOTO BERDASARKAN KATEGORI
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
    // 9. BUAT BAGIAN FOTO TAMBAHAN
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

    // ==========================================
    // 10. AKTIFKAN KEMBALI ANIMASI
    // ==========================================

    activateReveal();

    console.log('Website dan foto berhasil dimuat.');

  } catch (error) {
    console.error('Portfolio gagal dimuat:', error);

    // Pastikan konten utama tetap terlihat
    activateReveal();

    window.__portfolioAppStarted = false;
  }
})();
