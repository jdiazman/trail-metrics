<div align="center">
  <table>
    <tr>
      <td width="180" align="center">
        <img src="tm-logo.png" alt="TrailMetrics logo" width="160" height="160" style="border-radius: 50%; object-fit: cover;">
      </td>
      <td>
        <h1>TrailMetrics</h1>
        <p><strong>Personal endurance analytics powered by Strava.</strong></p>
      </td>
    </tr>
  </table>
</div>

An open source personal tool to explore, analyze and visualize endurance training data through Garmin API data. Aimed to help out planning and race preparation for endurance athletes.

## 🚧 Project Status
This repository is currently in its early development phase.  
Work in progress includes:
- Setting up the project structure
- Base clients for external data providing APIs established
- Basic Middleware layer, security baseline
- Basic repo config, dependency management, CI

## ✔️ Next Steps
- Build functional client APIs, based on available swagger doc
- Setup data-model and architecture for storage
- Design the frontend map and main areas

## 🎯 Goals
- Analyze key training metrics
- Generate training reports
- Provide a clear, continuous view of athlete development and training lods to help in planning.
- Traning load goals and achievements

## 🧠 Architecture
- Backend: Node.js + Express + TypeScript
  - TypeScript Strava API Client (Module)
  - TypeScript Garmin API Client (Module)
- Frontend: React + TypeScript + Vite

## Getting Started
Use the following commands to set up the project locally:
```bash
# Clone the repository
git clone https://github.com/trailmetrics/trailmetrics.git
# Navigate to the project directory
cd trailmetrics
# Install dependencies for the backend
cd app/api
npm install
# Install dependencies for the frontend
cd ../web
npm install
```

## 🤝 Contributing
The project is under construction, but suggestions and ideas are welcome.

## 📄 License
To be added later.
