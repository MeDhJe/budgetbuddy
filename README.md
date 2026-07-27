<<<<<<< HEAD
# BudgetBuddy

A local backend proxy server for BudgetBuddy frontend that handles API requests to OpenRouter and Anthropic APIs.

## Features

- Express.js backend proxy
- Local server to handle API requests securely
- Serves BudgetBuddy HTML frontend
- Environment-based configuration

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- OpenRouter API key (get one at https://openrouter.ai)

## Installation

1. Clone this repository:
```bash
git clone https://github.com/YOUR_USERNAME/budgetbuddy.git
cd budgetbuddy
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory:
```
OPENROUTER_API_KEY=your_api_key_here
PORT=3000
```

## Usage

Start the development server:
```bash
npm start
```

The application will be available at `http://localhost:3000`

## Running Tests

```bash
npm test
```

## Project Structure

- `server.js` - Main Express server
- `budgetbuddy.html` - Frontend HTML interface
- `package.json` - Project dependencies and scripts
- `test/` - Test files

## Environment Variables

- `OPENROUTER_API_KEY` - Your OpenRouter API key
- `PORT` - Server port (default: 3000)

## License

MIT
=======
# budgetbuddy
>>>>>>> d617ff8c5a2e157cc298f9615d96d20c4efb6c9f
