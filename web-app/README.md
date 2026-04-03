# WCC ERP Web Application

This is the web-compatible version of the WCC ERP application, designed for deployment on web hosting platforms.

## Features

- **Web-based**: Runs in any modern browser
- **Data Persistence**: Uses localStorage for data storage
- **Responsive Design**: Works on desktop and mobile devices
- **Offline Capable**: Can work without internet connection after initial load
- **No Installation Required**: Access directly through web browser

## Deployment Instructions

### 1. Build the Application
```bash
npm run build
```

This creates a `dist` folder with all the production files.

### 2. Upload Files
Upload the contents of the `dist` folder to your web hosting provider.

### 3. Configure Your Host
Most hosting providers support static file hosting. The application works with:
- Traditional web hosting (cPanel, etc.)
- Cloud hosting (AWS S3, Google Cloud Storage)
- CDN hosting (Netlify, Vercel, GitHub Pages)
- VPS/Dedicated servers

### 4. Domain Configuration
Point your domain to the hosting location where you uploaded the files.

## Technical Details

### Data Storage
- Uses browser's localStorage API
- Data is stored locally in the user's browser
- Each user has their own separate data storage
- Data persists between sessions but is browser-specific

### Browser Support
- Chrome 60+
- Firefox 60+
- Safari 12+
- Edge 79+

### File Structure
```
dist/
├── assets/          # Compiled CSS and JS files
├── index.html       # Main HTML file
└── (other static assets)
```

## Limitations Compared to Desktop Version

1. **No File System Access**: Cannot directly access local files
2. **Browser Storage Limits**: localStorage typically limited to 5-10MB
3. **No Native Print Dialog**: Uses browser print functionality
4. **No System Integration**: Cannot integrate with operating system features
5. **Single User Per Browser**: Data is stored per browser profile

## Backup and Data Management

The application includes built-in backup functionality:
- **Export**: Download data as JSON file
- **Import**: Restore data from JSON backup
- **Print**: Print current dashboard view

## Security Considerations

- Data is stored locally in the browser
- No server-side processing of sensitive data
- HTTPS recommended for production deployment
- Regular backups recommended

## Customization

You can customize:
- Branding and colors in CSS files
- Company name and information
- Additional features as needed

## Support

For issues or questions about the web deployment:
1. Check browser console for error messages
2. Ensure modern browser is being used
3. Clear browser cache if experiencing issues
4. Verify all files were uploaded correctly

## Development

To run locally for development:
```bash
npm run dev
```

This starts a development server on http://localhost:3000