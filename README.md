# ConnectFlow - Smart Contact Management

ConnectFlow is a Farcaster Frame-based application that helps users intelligently prioritize, group, and message their contacts for more efficient communication. Built with Next.js, TypeScript, and modern web technologies.

## 🚀 Features

### Core Features
- **Intelligent Contact Prioritization**: AI-powered analysis of communication patterns to surface the most relevant contacts
- **Contextual Grouping**: Dynamic contact groups based on relationships, projects, or custom tags
- **Optimized Messaging**: Fast, reliable message transmission with Farcaster integration
- **Farcaster Frame Integration**: Native frame support for in-app interactions

### Technical Features
- **Real-time Updates**: Live contact and group synchronization
- **AI-Powered Insights**: OpenAI integration for contact analysis and prioritization
- **Secure Authentication**: Privy integration with Farcaster and wallet support
- **Responsive Design**: Mobile-first UI with dark theme
- **Type Safety**: Full TypeScript implementation
- **Database Integration**: Supabase with Row Level Security

## 🛠 Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript
- **Styling**: Tailwind CSS, Framer Motion
- **Authentication**: Privy (Farcaster + Wallet)
- **Database**: Supabase (PostgreSQL)
- **AI**: OpenAI GPT-4
- **Blockchain**: Base (Ethereum L2)
- **Social**: Farcaster Protocol

## 📋 Prerequisites

Before you begin, ensure you have:

- Node.js 18+ installed
- npm or yarn package manager
- A Supabase account and project
- A Privy account and app ID
- OpenAI API key
- Farcaster Hub access (optional, for production)

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd connectflow
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
```

### 3. Environment Setup

Create a `.env.local` file in the root directory:

```env
# Database
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Authentication
NEXT_PUBLIC_PRIVY_APP_ID=your_privy_app_id

# AI
OPENAI_API_KEY=your_openai_api_key

# Farcaster (optional)
FARCASTER_HUB_URL=https://hub.farcaster.xyz
FARCASTER_API_KEY=your_farcaster_api_key

# App
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

### 4. Database Setup

1. Create a new Supabase project
2. Run the database schema:

```bash
# Copy the contents of database/schema.sql and run it in your Supabase SQL editor
```

3. Enable Row Level Security in your Supabase dashboard

### 5. Run the Development Server

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

## 📁 Project Structure

```
connectflow/
├── src/
│   ├── app/                    # Next.js app directory
│   │   ├── api/               # API routes
│   │   │   ├── frame/         # Farcaster Frame endpoints
│   │   │   ├── contacts/      # Contact management APIs
│   │   │   ├── groups/        # Group management APIs
│   │   │   └── ai/            # AI analysis endpoints
│   │   ├── globals.css        # Global styles
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Home page
│   ├── components/            # React components
│   │   ├── ui/               # Base UI components
│   │   ├── contacts/         # Contact-related components
│   │   ├── groups/           # Group-related components
│   │   ├── layout/           # Layout components
│   │   └── frame/            # Frame-specific components
│   ├── hooks/                # Custom React hooks
│   │   ├── useContacts.ts    # Contact management hooks
│   │   └── useGroups.ts      # Group management hooks
│   ├── lib/                  # Utility libraries
│   │   ├── supabase.ts       # Database client and services
│   │   ├── farcaster.ts      # Farcaster integration
│   │   ├── openai.ts         # AI services
│   │   └── utils.ts          # Utility functions
│   └── types/                # TypeScript type definitions
├── database/
│   └── schema.sql            # Database schema
├── public/                   # Static assets
├── tailwind.config.js        # Tailwind configuration
├── next.config.js           # Next.js configuration
└── package.json             # Dependencies and scripts
```

## 🔧 Configuration

### Supabase Setup

1. Create a new project in [Supabase](https://supabase.com)
2. Go to Settings > API to get your URL and keys
3. Run the SQL schema from `database/schema.sql`
4. Enable Row Level Security for all tables

### Privy Setup

1. Create an account at [Privy](https://privy.io)
2. Create a new app and configure:
   - Login methods: Farcaster, Wallet
   - Supported chains: Base (8453)
   - Embedded wallets: Enabled

### OpenAI Setup

1. Get an API key from [OpenAI](https://platform.openai.com)
2. Add it to your environment variables
3. Ensure you have sufficient credits for GPT-4 usage

## 🎯 Usage

### For Users

1. **Connect**: Use Farcaster or wallet to authenticate
2. **Import**: Import your Farcaster network as contacts
3. **Prioritize**: Use AI to analyze and prioritize contacts
4. **Group**: Create custom groups for better organization
5. **Message**: Send messages through the integrated interface

### For Developers

#### Adding New Contact Fields

1. Update the `Contact` type in `src/types/index.ts`
2. Modify the database schema in `database/schema.sql`
3. Update the Supabase service in `src/lib/supabase.ts`
4. Adjust UI components as needed

#### Creating Custom AI Analysis

1. Add new analysis types to `PrioritizationRequest` type
2. Implement analysis logic in `src/lib/openai.ts`
3. Update the UI to support new analysis options

#### Adding Frame Actions

1. Create new button handlers in `src/app/api/frame/route.ts`
2. Add corresponding frame metadata
3. Test with Farcaster frame validators

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## 🚀 Deployment

### Vercel (Recommended)

1. Connect your GitHub repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Manual Deployment

```bash
# Build the application
npm run build

# Start production server
npm start
```

## 🔒 Security

- **Row Level Security**: All database operations are secured by user context
- **API Validation**: All API endpoints validate user authentication
- **Frame Validation**: Farcaster frame requests are cryptographically verified
- **Environment Variables**: Sensitive data is stored in environment variables

## 💰 Business Model

ConnectFlow uses a micro-transaction model:

- **Contact Group Creation**: $0.05 per group
- **AI Prioritization**: $0.10 per analysis
- **Payment Processing**: Integrated with Base blockchain

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 API Documentation

### Contacts API

- `GET /api/contacts` - Get user's contacts
- `POST /api/contacts` - Create new contact
- `PUT /api/contacts/:id` - Update contact
- `DELETE /api/contacts/:id` - Delete contact

### Groups API

- `GET /api/groups` - Get user's groups
- `POST /api/groups` - Create new group
- `PUT /api/groups/:id` - Update group
- `DELETE /api/groups/:id` - Delete group

### AI API

- `POST /api/ai/prioritize` - Analyze and prioritize contacts
- `POST /api/ai/suggest-groups` - Get group name suggestions
- `POST /api/ai/relationship-insights` - Get relationship insights

### Frame API

- `GET /api/frame` - Get frame metadata
- `POST /api/frame` - Handle frame interactions

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Issues**
   - Verify Supabase URL and keys
   - Check Row Level Security policies

2. **Authentication Problems**
   - Ensure Privy app ID is correct
   - Verify Farcaster integration settings

3. **AI Analysis Failures**
   - Check OpenAI API key and credits
   - Verify request format and limits

4. **Frame Not Loading**
   - Validate frame metadata format
   - Check CORS settings for frame endpoints

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Farcaster](https://farcaster.xyz) for the decentralized social protocol
- [Privy](https://privy.io) for seamless authentication
- [Supabase](https://supabase.com) for the backend infrastructure
- [OpenAI](https://openai.com) for AI capabilities
- [Base](https://base.org) for the blockchain infrastructure

## 📞 Support

For support, email support@connectflow.app or join our [Discord community](https://discord.gg/connectflow).

---

Built with ❤️ for the Farcaster ecosystem
