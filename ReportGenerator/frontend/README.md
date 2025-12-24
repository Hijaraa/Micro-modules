# SafeOps Report Generator - Frontend

A modern, responsive frontend application for the SafeOps Security Report Generator microservice.

## Features

- 🎨 **Modern UI/UX** - Clean, professional design with marine blue color palette
- 📱 **Responsive Design** - Works seamlessly on desktop, tablet, and mobile
- 🔍 **Search & Filter** - Easy project search and report filtering
- 📊 **Dashboard** - Overview with statistics and report cards
- 📄 **Report Viewer** - View reports in PDF, HTML, or SARIF formats
- ⬇️ **Download** - Download reports in multiple formats
- 🚀 **Fast & Lightweight** - Built with Vite for optimal performance

## Tech Stack

- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Lucide React** - Icon library
- **date-fns** - Date formatting

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- ReportGenerator backend running on `http://localhost:8085`

### Installation

```bash
cd frontend
npm install
```

### Development

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

### Preview Production Build

```bash
npm run preview
```

## Project Structure

```
frontend/
├── src/
│   ├── components/      # Reusable UI components
│   │   ├── Header.tsx
│   │   ├── ReportCard.tsx
│   │   ├── LoadingSpinner.tsx
│   │   └── ErrorAlert.tsx
│   ├── pages/           # Page components
│   │   ├── Dashboard.tsx
│   │   └── ReportDetails.tsx
│   ├── services/        # API services
│   │   └── api.ts
│   ├── styles/          # Global styles
│   │   └── index.css
│   ├── types/           # TypeScript types
│   │   └── report.ts
│   ├── App.tsx          # Main app component
│   └── main.tsx         # Entry point
├── index.html
├── package.json
├── tsconfig.json
├── tailwind.config.js
└── vite.config.ts
```

## Color Palette

The application uses a marine blue color scheme:

- **Marine Blue** (`#0066cc`) - Primary color
- **Navy** (`#001f54`) - Dark backgrounds
- **Cyan** (`#00bcd4`) - Accent color

## API Integration

The frontend consumes the following endpoints:

- `GET /api/reports/{id}?format={pdf|html|sarif}` - Get report file
- `GET /api/reports/project/{projectName}` - Get reports by project
- `GET /api/reports/health` - Health check

## Environment Variables

Create a `.env` file in the frontend directory:

```env
VITE_API_URL=http://localhost:8085/api
```

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## License

MIT


