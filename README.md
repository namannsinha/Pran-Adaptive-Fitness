# Prana Arcade — AI-Powered Adaptive Fitness Platform

> A gamified AI fitness platform that uses real-time computer vision to act as a virtual fitness coach, analyze exercises, track performance, and dynamically adapt workouts to the user.

## Overview

**Prana Arcade** is an AI-powered fitness web application designed to make workouts more interactive, personalized, and engaging through gamification and computer vision.

The system uses **MediaPipe Pose** and **OpenCV** to analyze the user's movements through their camera in real time. Exercise performance and movement information are used to provide feedback and adapt the workout experience.

The application also integrates the **Google Gemini API** to generate personalized fitness recommendations and assist the adaptive workout system.

Instead of simply providing a fixed workout routine, Prana Arcade aims to create a more interactive experience where the workout can respond to the user's performance.

---

## Key Features

### Gamified Fitness Experience

* Converts workouts into an interactive gaming-style experience.
* Uses a game-oriented interface to make exercise more engaging.
* Provides performance-based feedback during workouts.

### Real-Time Pose Detection

* Uses **MediaPipe Pose** to detect body landmarks through the camera.
* Uses **OpenCV** for real-time image and video processing.
* Tracks body movement during supported exercises.

### Exercise Analysis

* Uses detected body landmarks to analyze exercise movements.
* Tracks exercise performance and repetitions where supported.
* Provides real-time feedback based on movement.

### AI-Powered Personalization

* Integrates the **Google Gemini API** for personalized recommendations.
* Uses user performance and workout information to generate adaptive suggestions.
* Provides an AI-driven coaching experience.

### Adaptive Workout System

* Adjusts the workout experience according to user performance.
* Uses performance information to influence workout difficulty and recommendations.
* Moves beyond a fixed workout routine toward personalized training.

### Performance Tracking

* Records workout-related performance information.
* Generates structured workout/performance information for the application.
* Uses performance data as an input for personalization.

---

## System Architecture

The overall workflow of Prana Arcade can be represented as:

```text
                         ┌──────────────────┐
                         │      User        │
                         └────────┬─────────┘
                                  │
                                  ▼
                         ┌──────────────────┐
                         │  Web Application │
                         │  / Game Interface│
                         └────────┬─────────┘
                                  │
                         Camera Input
                                  │
                                  ▼
                    ┌─────────────────────────┐
                    │     OpenCV + MediaPipe  │
                    │      Pose Detection     │
                    └────────────┬────────────┘
                                 │
                         Pose Landmarks
                                 │
                                 ▼
                    ┌─────────────────────────┐
                    │    Exercise Analysis    │
                    │  Movement / Repetition  │
                    │       Evaluation        │
                    └────────────┬────────────┘
                                 │
                                 ▼
                    ┌─────────────────────────┐
                    │    Adaptive Engine      │
                    │ Workout / Performance   │
                    │       Adjustment        │
                    └────────────┬────────────┘
                                 │
                    ┌────────────┴────────────┐
                    │                         │
                    ▼                         ▼
          ┌──────────────────┐      ┌──────────────────┐
          │ Workout/Game     │      │ Google Gemini API│
          │ Experience       │      │ AI Recommendations│
          └──────────────────┘      └─────────┬────────┘
                                              │
                                              ▼
                                   Personalized Feedback
```

### Basic Data Flow

```text
Camera
   ↓
Video Frames
   ↓
Pose Detection
   ↓
Body Landmarks
   ↓
Exercise Analysis
   ↓
Performance Data
   ↓
Adaptive Workout Logic
   ↓
Game / Workout Feedback
   ↓
Gemini-powered Recommendations
```

---

## Tech Stack

| Category                 | Technology                           |
| ------------------------ | ------------------------------------ |
| Programming Language     | Python / JavaScript                  |
| Computer Vision          | OpenCV                               |
| Pose Estimation          | MediaPipe                            |
| Generative AI            | Google Gemini API                    |
| Frontend / Web           | Web technologies used in the project |
| Game / Interactive Layer | Three.js / WebGL                     |
| Configuration            | JSON                                 |
| AI & Personalization     | Gemini API + Adaptive Logic          |

> Update this table if your final repository uses a different frontend/backend stack.

---

## 📂 Project Structure

The project is organized around the major components of the fitness platform:

```text
Prana-Arcade/
│
├── frontend/                 # Web / game interface
│
├── backend/                  # Application backend
│
├── ai/                       # AI and computer vision components
│   ├── pose_detection/
│   ├── exercise_analysis/
│   └── adaptive_engine/
│
├── config/                   # Application/game configuration
│
├── assets/                   # Static assets
│
├── screenshots/              # Project screenshots
│
├── .env.example              # Environment variable template
├── .gitignore
├── requirements.txt
└── README.md
```

> Adjust the structure above to match the actual repository before publishing.

---

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/namannsinha/PRAN-ADAPTIVE-FITNESS
cd Prana-Arcade
```

### 2. Create a Python virtual environment

```bash
python -m venv venv
```

Activate it on macOS/Linux:

```bash
source venv/bin/activate
```

On Windows:

```bash
venv\Scripts\activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key
```

**Never commit the `.env` file or your actual API key to GitHub.**

A `.env.example` file is included to show the required configuration.

### 5. Start the application

```bash
# Use the project's actual startup command here
```

Then open the application in your browser.

---

## Environment Variables

The application requires configuration for external services.

Example:

```env
GEMINI_API_KEY=
```

Create your own `.env` file using `.env.example` as a reference.

### Security

Do **not** commit:

* API keys
* `.env` files
* passwords
* access tokens
* private credentials
* service-account files

---

## How the AI System Works

Prana Arcade combines computer vision and generative AI rather than relying on a single AI component.

### Computer Vision Layer

The camera provides a video stream that is processed using OpenCV.

MediaPipe Pose detects body landmarks from the video frames.

```text
Camera
   ↓
OpenCV
   ↓
MediaPipe Pose
   ↓
Body Landmarks
   ↓
Exercise Analysis
```

These landmarks provide information about the user's body position and movement.

### Adaptive Layer

The exercise analysis produces performance information that can be used by the adaptive system.

The system can use factors such as:

* Exercise performance
* Repetition progress
* Workout difficulty
* User interaction
* Previous workout information

to influence the workout experience.

### Generative AI Layer

Google Gemini is integrated to provide personalized recommendations based on the available user and workout context.

```text
User / Workout Data
        ↓
Performance Information
        ↓
Adaptive System
        ↓
Gemini API
        ↓
Personalized Recommendations
```

---

## Project Goals

The main goals of Prana Arcade are:

1. Make fitness more engaging through gamification.
2. Use computer vision to provide real-time exercise interaction.
3. Reduce dependence on fixed workout routines.
4. Personalize workouts based on user performance.
5. Use generative AI to provide intelligent fitness recommendations.
6. Create an interactive virtual coaching experience.

---

## Limitations

* Pose detection performance can vary depending on lighting, camera position, and visibility of the user.
* Exercise analysis is currently limited to the exercises implemented in the system.
* Real-time computer-vision performance depends on the user's hardware.
* Gemini-powered recommendations require access to the configured API.
* The application is designed as a fitness assistance and personalization system and is not a replacement for professional medical or fitness advice.

---

## Demo

Add a short demonstration video or GIF showing:

```text
User starts workout
       ↓
Camera detects movement
       ↓
Pose landmarks are detected
       ↓
Exercise is analyzed
       ↓
Performance is tracked
       ↓
Workout adapts
       ↓
AI provides personalized feedback
```

---

## Technologies & Concepts Demonstrated

This project demonstrates practical implementation of:

* Computer Vision
* Pose Estimation
* Real-Time Video Processing
* Generative AI
* API Integration
* AI Personalization
* Adaptive Systems
* Gamification
* Web Application Development
* Real-Time User Interaction

---

## Project

**Prana Arcade — AI-Powered Adaptive Fitness Platform**

Developed as an AI/Computer Vision project combining real-time pose estimation, adaptive workout logic, gamification, and generative AI.

---

## License

This project is available under the MIT License.

See the `LICENSE` file for details.
