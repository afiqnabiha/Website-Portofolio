
(async function () {
  // Mencegah aplikasi berjalan dua kali
  if (window.__portfolioAppStarted) return;
  window.__portfolioAppStarted = true;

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

    // Memuat konten website
    const { data: content, error: contentError } = await supabase
      .from('site_content')
      .select('content_html')
      .eq('id', 'main')
      .maybeSingle();

    if (contentError) throw contentError;

    const main = document.querySelector('main');
    if (!main) return;

    // Sementara menonaktifkan penggantian seluruh konten utama
// if (content?.content_html) {
//   main.innerHTML = content.content_html;
// }

    // Mengambil foto dari database
    const { data: photos, error: photoError } = await supabase
      .from('portfolio_photos')
      .select('*')
      .order('created_at', { ascending: false });

    if (photoError) throw photoError;
    if (!photos?.length) return;

    // Mencegah foto ditambahkan berulang
    main.querySelectorAll('[data-dynamic-photo="true"]')
      .forEach(el => el.remove());

    // Pengaturan kategori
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
        target: '#contact'
      },
      other: {
        title: 'Dokumentasi Lainnya',
        target: '#contact'
      }
    };

    // KATEGORI GALLERY:
    // Tambahkan foto langsung ke kolase yang sudah ada
    const gallerySide = main.querySelector('#moments .gallery-side');

    const galleryPhotos = photos.filter(
      photo => photo.category === 'gallery'
    );

    if (gallerySide) {
      galleryPhotos.forEach(photo => {
        if (!photo.image_url) return;

        const card = document.createElement('div');
        card.className = 'gallery reveal';
        card.dataset.dynamicPhoto = 'true';

        const img = document.createElement('img');

        try {
          const parsed = new URL(photo.image_url);
          if (!['http:', 'https:'].includes(parsed.protocol)) return;
        } catch {
          return;
        }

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

    // Kategori selain Gallery
    const grouped = new Map();

    photos.forEach(photo => {
      if (
        photo.category === 'gallery' ||
        !categorySettings[photo.category]
      ) return;

      if (!grouped.has(photo.category)) {
        grouped.set(photo.category, []);
      }

      grouped.get(photo.category).push(photo);
    });

    grouped.forEach((items, category) => {
      const setting = categorySettings[category];
      const target = main.querySelector(setting.target);

      if (!target) {
        console.warn('Lokasi tidak ditemukan:', setting.target);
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
        'repeat(auto-fit,minmax(200px,1fr))';
      grid.style.gap = '18px';

      items.forEach(photo => {
        if (!photo.image_url) return;

        const card = document.createElement('article');
        card.style.overflow = 'hidden';
        card.style.borderRadius = '15px';
        card.style.background = 'var(--card-bg,#fff)';

        const img = document.createElement('img');

        try {
          const parsed = new URL(photo.image_url);
          if (!['http:', 'https:'].includes(parsed.protocol)) return;
        } catch {
          return;
        }

        img.src = photo.image_url;
        img.alt = photo.title || 'Foto portofolio';
        img.loading = 'lazy';
        img.style.width = '100%';
        img.style.height = 'auto';
        img.style.maxHeight = '500px';
        img.style.objectFit = 'contain';
        img.style.display = 'block';
        img.style.background = '#ffffff';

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

      section.appendChild(grid);
      target.after(section);
    });

    //
// Animasi reveal
const revealElements = main.querySelectorAll('.reveal');

// Tampilkan konten terlebih dahulu agar tidak blank
revealElements.forEach(el => {
  el.classList.add('visible');
});


  // Aktifkan animasi untuk elemen yang belum terlihat
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.05 });

    revealElements.forEach(el => {
      observer.observe(el);
    });
  }

  } catch (error) {
    console.error('Portfolio gagal dimuat:', error);
    window.__portfolioAppStarted = false;
  }
})();
