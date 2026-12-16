import 'dotenv/config';
import bcrypt from 'bcrypt';
import { db } from './config/db.js';

const TEST_ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || '';
const TEST_ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || '';

if (!TEST_ADMIN_EMAIL || !TEST_ADMIN_PASSWORD) {
    console.error('❌ Missing required environment variables: TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD must be set');
    process.exit(1);
}

async function seed() {
    try {
        console.log('🌱 Starting database seed for QuinTeriors...\n');

        // 1. ADMINS
        let adminId: number;
        const [existingAdmins] = await db.query('SELECT id FROM admins WHERE email = ?', [TEST_ADMIN_EMAIL]);
        const adminRows = existingAdmins as Array<{ id: number }>;

        if (adminRows.length > 0 && adminRows[0]) {
            adminId = adminRows[0].id;
            console.log(`⚠ Admin "${TEST_ADMIN_EMAIL}" already exists (ID: ${adminId}). Skipping.`);
        } else {
            const password_hash = await bcrypt.hash(TEST_ADMIN_PASSWORD, 12);
            const [res] = await db.query(
                'INSERT INTO admins (email, password_hash, role) VALUES (?, ?, ?)',
                [TEST_ADMIN_EMAIL, password_hash, 'super_admin']
            );
            adminId = (res as { insertId: number }).insertId;
            console.log(`✓ Created super_admin: ${TEST_ADMIN_EMAIL} (ID: ${adminId})`);
        }

        // 2. SETTINGS (Single row for site configuration)
        const [existingSettings] = await db.query('SELECT id FROM settings LIMIT 1');
        if ((existingSettings as Array<{ id: number }>).length === 0) {
            await db.query(
                `INSERT INTO settings (
                    site_name, tagline, headline, sub_headline,
                    phone, whatsapp, email,
                    address, city, state, country,
                    facebook_url, tiktok_url,
                    business_hours_weekdays, business_hours_saturday
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    'QuinTeriors',
                    'Luxury Interior Design & Custom Spaces',
                    'Transforming Houses Into Timeless Homes',
                    'Bespoke residential and commercial interior architecture, custom furniture, and turnkey renovations.',
                    '+234 800 123 4567',
                    '+2348001234567',
                    'hello@quinteriors.com',
                    '14 Factory Road, GRA',
                    'Aba',
                    'Abia',
                    'Nigeria',
                    'https://facebook.com',
                    'https://tiktok.com',
                    'Mon - Fri: 8:30 AM - 5:30 PM',
                    'Sat: 10:00 AM - 4:00 PM',
                ]
            );
            console.log('✓ Seeded settings');
        } else {
            console.log('⚠ Settings already exist. Skipping.');
        }

        // 3. PAGES
        const pagesData = [
            {
                title: 'About Us',
                slug: 'about-us',
                content: 'QuinTeriors is a full-service interior design studio dedicated to crafting functional, elegant spaces tailored to your lifestyle.',
                meta_title: 'About QuinTeriors | Interior Design Studio',
                meta_description: 'Learn about our design philosophy, team, and bespoke interior projects.',
                is_published: 1,
            },
            {
                title: 'Privacy Policy',
                slug: 'privacy-policy',
                content: 'We respect your privacy and protect any contact details submitted through our consultation forms.',
                meta_title: 'Privacy Policy | QuinTeriors',
                meta_description: 'How QuinTeriors collects and protects client information.',
                is_published: 1,
            },
        ];

        for (const page of pagesData) {
            const [rows] = await db.query('SELECT id FROM pages WHERE slug = ?', [page.slug]);
            if ((rows as Array<{ id: number }>).length === 0) {
                await db.query(
                    'INSERT INTO pages (title, slug, content, meta_title, meta_description, is_published) VALUES (?, ?, ?, ?, ?, ?)',
                    [page.title, page.slug, page.content, page.meta_title, page.meta_description, page.is_published]
                );
            }
        }
        console.log('✓ Seeded pages');

        // 4. SERVICES
        const servicesData = [
            {
                name: 'Residential Interior Design',
                slug: 'residential-interior-design',
                description: 'Complete home makeovers, living room styling, bedroom sanctuaries, and space planning.',
                image_url: 'https://unsplash.com',
                is_featured: 1,
            },
            {
                name: 'Commercial & Office Spaces',
                slug: 'commercial-office-spaces',
                description: 'Modern, productive office layouts, retail boutiques, and hospitality interiors.',
                image_url: 'https://unsplash.com',
                is_featured: 1,
            },
            {
                name: 'Custom Furniture & Cabinetry',
                slug: 'custom-furniture-cabinetry',
                description: 'Handcrafted wardrobes, kitchen cabinets, TV consoles, and bespoke upholstered pieces.',
                image_url: 'https://unsplash.com',
                is_featured: 0,
            },
        ];

        const serviceIds: Record<string, number> = {};
        for (const svc of servicesData) {
            const [rows] = await db.query('SELECT id FROM services WHERE slug = ?', [svc.slug]);
            const existing = rows as Array<{ id: number }>;
            if (existing.length > 0 && existing[0]) {
                serviceIds[svc.slug] = existing[0].id;
            } else {
                const [res] = await db.query(
                    'INSERT INTO services (name, slug, description, image_url, is_featured) VALUES (?, ?, ?, ?, ?)',
                    [svc.name, svc.slug, svc.description, svc.image_url, svc.is_featured]
                );
                serviceIds[svc.slug] = (res as { insertId: number }).insertId;
            }
        }
        console.log('✓ Seeded services');

        // 5. SERVICE ITEMS
        const residentialId = serviceIds['residential-interior-design'];
        const commercialId = serviceIds['commercial-office-spaces'];

        const [existingServiceItems] = await db.query('SELECT id FROM service_items LIMIT 1');
        if ((existingServiceItems as Array<{ id: number }>).length === 0 && residentialId && commercialId) {
            await db.query(
                'INSERT INTO service_items (service_id, name, description, image_url) VALUES (?, ?, ?, ?), (?, ?, ?, ?)',
                [
                    residentialId,
                    '3D Space Visualization',
                    'Photorealistic 3D renders so you can walk through your home before construction begins.',
                    'https://unsplash.com',
                    commercialId,
                    'Acoustic & Lighting Planning',
                    'Ergonomic lighting and soundproofing solutions tailored for executive offices.',
                    'https://unsplash.com',
                ]
            );
            console.log('✓ Seeded service_items');
        } else {
            console.log('⚠ Service items already exist. Skipping.');
        }

        // 6. PORTFOLIO (Before & After projects)
        const [existingPortfolio] = await db.query('SELECT id FROM portfolio LIMIT 1');
        if ((existingPortfolio as Array<{ id: number }>).length === 0) {
            await db.query(
                `INSERT INTO portfolio (title, category, before_image, after_image, description, is_featured) VALUES 
                (?, ?, ?, ?, ?, ?),
                (?, ?, ?, ?, ?, ?)`,
                [
                    'Minimalist Duplex Living Room',
                    'Residential',
                    'https://unsplash.com',
                    'https://unsplash.com',
                    'Full living area renovation featuring POP ceiling lighting, warm oak paneling, and custom sectional seating.',
                    1,
                    'Executive Tech Hub & Lounge',
                    'Commercial',
                    'https://unsplash.com',
                    'https://unsplash.com',
                    'Converted an open shell floor into a collaborative workspace with glass partitions and acoustic baffles.',
                    1,
                ]
            );
            console.log('✓ Seeded portfolio');
        } else {
            console.log('⚠ Portfolio already exists. Skipping.');
        }

        // 7. GALLERY
        const [existingGallery] = await db.query('SELECT id FROM gallery LIMIT 1');
        if ((existingGallery as Array<{ id: number }>).length === 0) {
            await db.query(
                `INSERT INTO gallery (title, image_url, category) VALUES 
                (?, ?, ?),
                (?, ?, ?),
                (?, ?, ?)`,
                [
                    'Modern Marble Kitchen Island',
                    'https://unsplash.com',
                    'Kitchen',
                    'Warm Neutral Master Suite',
                    'https://unsplash.com',
                    'Bedroom',
                    'Contemporary Dining Chandelier',
                    'https://unsplash.com',
                     'Dining',
]
);
            console.log('✓ Seeded gallery');
        } else {
            console.log('⚠ Gallery already exists. Skipping.');
        }
        // 8. TESTIMONIALS
        const [existingTestimonials] = await db.query('SELECT id FROM testimonials LIMIT 1');
        if ((existingTestimonials as Array<{ id: number }>).length === 0) {
            await db.query(
                `INSERT INTO testimonials(name, message, rating, is_featured) VALUES(?, ?, ?, ?), (?, ?, ?, ?)`,
                [
                    'Chinedu Okafor',
                    'QuinTeriors completely transformed our 4-bedroom duplex. Their attention to lighting and custom cabinetry exceeded every expectation.',
                    5,
                    1,
                    'Amaka Nwosu',
                    'Professional from the initial 3D design to final installation. They delivered our boutique interior right on schedule.',
                    5,
                    1,
                ]
            );
            console.log('✓ Seeded testimonials');
        } else {
            console.log('⚠ Testimonials already exist. Skipping.');
        }
        // 9. LEADS
        const [existingLeads] = await db.query('SELECT id FROM leads LIMIT 1');
        if ((existingLeads as Array<{ id: number }>).length === 0) {
            await db.query(
                `INSERT INTO leads(name, phone, email, message, service_id, status, ip_address, user_agent) VALUES(?, ?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    'Emeka Eze',
                    '+2348031112233',
                    'emeka.eze@example.com',
                    'Looking for a full living room and kitchen remodel quote.',
                    residentialId ?? null,
                    'new',
                    '127.0.0.1',
                    'Mozilla/5.0 (Seed Script)',
                    'Ngozi Adeyemi',
                    '+2348054445566',
                    'ngozi.a@example.com',
                    'Need interior branding and furniture for a new office space.',
                    commercialId ?? null,
                    'contacted',
                    '127.0.0.1',
                    'Mozilla/5.0 (Seed Script)',
                    'Tunde Bakare',
                    '+2348097778899',
                    null,
                    'Interested in custom bedroom wardrobes.',
                    serviceIds['custom-furniture-cabinetry'] ?? null,
                    'closed',
                    '127.0.0.1',
                    'Mozilla/5.0 (Seed Script)',
                ]
            );
            console.log('✓ Seeded leads');
        } else {
            console.log('⚠ Leads already exist. Skipping.');
        }
        // 10. UPLOADS
        const [existingUploads] = await db.query('SELECT id FROM uploads LIMIT 1');
        if ((existingUploads as Array<{ id: number }>).length === 0) {
            await db.query(
                'INSERT INTO uploads (file_name, file_url, file_type, uploaded_by) VALUES (?, ?, ?, ?)',
                [
                    'sample-hero-banner.jpg',
                    '/uploads/sample-hero-banner.jpg',
                    'image/jpeg',
                    adminId,
                ]
            );
            console.log('✓ Seeded uploads');
        } else {
            console.log('⚠ Uploads already exist. Skipping.');
        }
        console.log('\n🎉 Database seeding completed successfully!');
        console.log(`🔐 Login at POST /api/v1/auth/login with: ${TEST_ADMIN_EMAIL}`);
        process.exit(0);
    } catch (error) {
        console.error('❌ Seed failed:', error);
        process.exit(1);
    }
}
seed();