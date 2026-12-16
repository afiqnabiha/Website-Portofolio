(async function () {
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

    // 1. Memuat konten website yang tersimpan
    const { data: content, error: contentError } = await supabase
      .from('site_content')
      .select('content_html')
      .eq('id', 'main')
      .maybeSingle();

    if (contentError) throw contentError;

    const main = document.querySelector('main');
    if (!main) return;

    if (content?.content_html) {
      main.innerHTML = content.content_html;
    }

    // 2. Menambahkan gaya galeri foto
    if (!document.getElementById('portfolio-photo-style')) {
      const style = document.createElement('style');
      style.id = 'portfolio-photo-style';
      style.textContent = `
        .dynamic-photo-section {
          padding: 55px 6%;
          width: 100%;
        }
        .dynamic-photo-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
          gap: 18px;
          margin-top: 25px;
        }
        .dynamic-photo-card {
          overflow: hidden;
          border-radius: 15px;
          background: var(--card-bg, #fff);
          border: 1px solid var(--border-color, #ddd);
        }
        .dynamic-photo-card img {
          width: 100%;
          height: 220px;
          object-fit: cover;
          display: block;
        }
        .dynamic-photo-info {
          padding: 14px;
        }
        .dynamic-photo-info h3 {
          margin: 0 0 7px;
          font-size: 16px;
        }
        .dynamic-photo-info p {
          margin: 0;
          font-size: 13px;
          line-height: 1.6;
        }
        @media(max-width: 600px) {
          .dynamic-photo-section {
            padding: 35px 5%;
          }
          .dynamic-photo-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }
          .dynamic-photo-card img {
            height: 155px;
          }
        }
      `;
      document.head.appendChild(style);
    }

    // 3. Mengambil foto dari Supabase
    const { data: photos, error: photoError } = await supabase
      .from('portfolio_photos')
      .select('*')
      .order('created_at', { ascending: false });

    if (photoError) throw photoError;

    if (!photos || photos.length === 0) {
      console.log('Belum ada foto tambahan.');
      return;
    }

    // 4. Menentukan lokasi setiap kategori
    const categorySettings = {
      profile: {
        title: 'Foto Profil',
        target: '#home',
        position: 'after'
      },
      about: {
        title: 'Foto Tentang Saya',
        target: '#about',
        position: 'after'
      },
      projects: {
        title: 'Dokumentasi Proyek',
        target: '#work',
        position: 'after'
      },
      gallery: {
        title: 'Galeri Foto',
        target: '#moments',
        position: 'after'
      },
      certificates: {
        title: 'Sertifikat & Penghargaan',
        target: '#contact',
        position: 'before'
      },
      new_section: {
        title: 'Foto Tambahan',
        target: '#contact',
        position: 'before'
      },
      other: {
        title: 'Dokumentasi Lainnya',
        target: '#contact',
        position: 'before'
      }
    };

    // 5. Membuat galeri berdasarkan kategori
    const grouped = new Map();

    photos.forEach(photo => {
      const category = photo.category;
      if (!categorySettings[category]) return;

      if (!grouped.has(category)) {
        grouped.set(category, []);
      }

      grouped.get(category).push(photo);
    });

    const insertions = new Map();

    grouped.forEach((items, category) => {
      const setting = categorySettings[category];
      const target = main.querySelector(setting.target);

      if (!target) {
        console.warn('Lokasi kategori tidak ditemukan:', setting.target);
        return;
      }

      const section = document.createElement('section');
      section.className = 'dynamic-photo-section';

      const heading = document.createElement('h2');
      heading.textContent = setting.title;
      section.appendChild(heading);

      const grid = document.createElement('div');
      grid.className = 'dynamic-photo-grid';

      items.forEach(photo => {
        const card = document.createElement('article');
        card.className = 'dynamic-photo-card';

        const image = document.createElement('img');

        // Hanya izinkan URL gambar HTTP/HTTPS
        try {
          const parsedUrl = new URL(photo.image_url);
          if (!['http:', 'https:'].includes(parsedUrl.protocol)) return;
        } catch {
          return;
        }

        image.src = photo.image_url;
        image.alt = photo.title || 'Foto portofolio';
        image.loading = 'lazy';

        const info = document.createElement('div');
        info.className = 'dynamic-photo-info';

        if (photo.title) {
          const title = document.createElement('h3');
          title.textContent = photo.title;
          info.appendChild(title);
        }

        if (photo.description) {
          const description = document.createElement('p');
          description.textContent = photo.description;
          info.appendChild(description);
        }

        card.appendChild(image);
        card.appendChild(info);
        grid.appendChild(card);
      });

      section.appendChild(grid);

      const key = setting.target + '-' + setting.position;

      if (!insertions.has(key)) {
        insertions.set(key, {
          target,
          position: setting.position,
          sections: []
        });
      }

      insertions.get(key).sections.push(section);
    });

    // 6. Memasukkan galeri ke website
    insertions.forEach(group => {
      const fragment = document.createDocumentFragment();

      group.sections.forEach(section => fragment.appendChild(section));

      if (group.position === 'before') {
        group.target.parentNode.insertBefore(fragment, group.target);
      } else {
        group.target.after(fragment);
      }
    });

    // 7. Mengaktifkan kembali animasi reveal
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });

      main.querySelectorAll('.reveal').forEach(element => {
        observer.observe(element);
      });
    }

    console.log('Foto portofolio berhasil dimuat.');

  } catch (error) {
    console.error('Gagal memuat konten website:', error);
  }
})();
