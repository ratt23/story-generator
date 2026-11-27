const { pool } = require('./lib/db.js');

exports.handler = async (event, context) => {
    try {
        const client = await pool.connect();
        const result = await client.query('SELECT * FROM doctors');
        client.release();

        const doctors = result.rows;
        const grouped = {};

        doctors.forEach(doc => {
            const specialty = doc.specialty || 'Umum';
            const key = specialty.toLowerCase().replace(/[^a-z0-9]/g, '-');

            if (!grouped[key]) {
                grouped[key] = {
                    title: specialty,
                    doctors: []
                };
            }

            grouped[key].doctors.push({
                id: doc.id,
                name: doc.name,
                specialty: specialty,
                image_url: doc.image_url,
                schedule: doc.schedule || null
            });
        });

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify(grouped)
        };
    } catch (error) {
        console.error('Error fetching doctors:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ error: 'Failed to fetch doctors', details: error.message })
        };
    }
};
