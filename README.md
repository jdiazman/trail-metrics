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

TrailMetrics is an early-stage, single-user prototype. The current MVP includes:

- A user-triggered Garmin activity sync API that stores activities in PostgreSQL.
- Activity upserts and persisted sync status.
- A React dashboard for triggering syncs, browsing activity summaries and setting current goals.
- API and frontend tests.
- Basic Ollama + Qwen AI Trainer Analysis -> Current week status + Compare against last 8 weeks

Goals vs current training analytics and automated/background syncing are not implemented yet.

## ✔️ Next Steps

- Define a reliable incremental sync strategy and show sync status in the dashboard.
- Add goal tracking against training analytics.
- Integrate MobX and a centralized Store / Model / View logic in frontend.
- Centralize styling in an AppTheme
- Backend API refactor, domain routing
- Re-org the frontend structure -> Aiming for Model / View / Store approach

## 🎯 Goals

- Analyze key training metrics
- Generate training reports
- Provide a clear, continuous view of athlete development and training lods to help in planning.
- Traning load goals vs achievements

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
