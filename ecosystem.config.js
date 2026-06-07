module.exports = {
    apps: [
        {
            name:   'hms-backend',
            script: 'src/server.js',
            cwd:    'C:\\Users\\MANNY\\Desktop\\HOTEL MANAGEMENT SYSTEM\\backend',
            env: {
                NODE_ENV:               'production',
                PORT:                   5000,
                DB_HOST:                'localhost',
                DB_PORT:                5432,
                DB_NAME:                'hotel_management',
                DB_USER:                'postgres',
                DB_PASSWORD:            'hotel123',
                JWT_SECRET:             'hotel_mgmt_super_secret_jwt_key_2026',
                JWT_EXPIRES_IN:         '8h',
                JWT_REFRESH_SECRET:     'hotel_mgmt_refresh_secret_key_2026',
                JWT_REFRESH_EXPIRES_IN: '7d',
            }
        },
        {
            name:   'hms-frontend',
            script: 'node_modules/serve/build/main.js',
            args: 'dist --listen 3000 --single',
            cwd:    'C:\\Users\\MANNY\\Desktop\\HOTEL MANAGEMENT SYSTEM\\frontend',
        }
    ]
};