# UNLOCK

### Your knowledge is the progression system.

> **Note — spec vs. shipped.** This is the pre-build product spec, kept as the design
> reference. The hackathon build ships the core of it: goal → generated knowledge
> graph, fog-of-war world map, adaptive diagnostic, mission types (challenge / build /
> roleplay with voice), measured mastery with threshold unlocks, root-cause diagnosis,
> overconfidence detection, and adaptive re-teaching. Sections describing Boss
> Battles, image/flashcard inputs, Listen missions, spaced-repetition revisits, and
> the standalone Knowledge Graph screen are **roadmap**, not in the current build.
> See [../README.md](../README.md) for what runs today.

## 1. Core Concept

UNLOCK is an AI-powered adaptive learning platform inspired by the progression system in open-world games like GTA.

Instead of giving every learner the same linear course, UNLOCK creates a dynamic **knowledge world** where learners progressively unlock new concepts, topics, paths, and challenges based on what they actually understand.

The core idea:

> **You don't finish a course. You unlock a world of knowledge.**

A learner starts with a small area of a subject available to them. As they complete missions and demonstrate mastery, new areas become unlocked.

The learner can choose different paths through the subject and return to previously explored areas whenever they want.

The world itself evolves as the learner evolves.

---

# 2. Example: Learning Japanese

A learner says:

> "I want to learn Japanese for my trip to Tokyo."

Instead of receiving a generic Japanese course, UNLOCK creates a personalized learning world.

### Starting Area

🟢 Basic Words

From there, the learner might unlock:

* Greetings
* Numbers
* Hiragana
* Basic Vocabulary
* Basic Grammar

Once they demonstrate enough mastery, additional areas become available:

* 🗣️ Conversation
* ✍️ Sentence Construction
* 🍜 Restaurant Japanese
* 🚆 Train Station Japanese
* 🏨 Hotel Japanese
* 🛍️ Shopping Japanese
* 🗺️ Asking for Directions
* 🎌 Japanese Culture

The learner can choose their own route.

For example:

```text
VOCABULARY
     │
     ├───────────────┐
     ↓               ↓
SENTENCES        CHARACTERS
     │               │
     ↓               ↓
CONVERSATION     CULTURE
     │               │
     └───────┬───────┘
             ↓
       REAL-WORLD
        SCENARIOS
```

The curriculum is therefore a **knowledge graph disguised as a game world**.

---

# 3. Fog of War

The learner does not initially see the entire learning world.

Only the concepts they have access to are visible.

The rest is hidden behind a "fog of war."

Example:

```text
🟢 Vocabulary Village
🟢 Basic Grammar
🟡 Sentence Street

████████████████████

       ???
       ???
    ???   ???
```

As the learner proves mastery, the fog clears and new areas appear.

This creates curiosity and gives the learner a reason to continue progressing.

---

# 4. The AI Game Master

The AI should not simply be a chatbot that explains lessons.

Gemini acts as the **AI Game Master**.

Its job is to continuously understand:

* What the learner knows
* What they don't know
* What misconceptions they have
* How confident they are
* Which learning formats work best for them
* What they should learn next
* Whether they are ready to unlock new areas

The key AI question is:

> **"Given everything I know about this learner, what should they do next?"**

---

# 5. Learner State

UNLOCK maintains a continuously evolving learner model.

Example:

```text
LEARNER STATE

Japanese
────────────────────

Vocabulary        82%
Hiragana          91%
Particles         44%
Sentence Making   38%
Listening         67%
Speaking          51%

Confidence

Vocabulary        76%
Particles         89%  ⚠️
Sentence Making   42%

Preferred Learning
Interactive > Visual > Text
```

Knowledge and confidence are tracked separately.

This allows the system to detect things like:

### Overconfidence

The learner is 90% confident but repeatedly gets a concept wrong.

### Underconfidence

The learner performs well but reports low confidence.

The AI can adapt accordingly.

---

# 6. AI Learning Detective

UNLOCK should not only tell a learner that they got something wrong.

It should try to determine **why**.

For example:

The learner repeatedly struggles with integration.

Instead of simply saying:

> "You need to practice integration."

UNLOCK analyzes the mistakes and discovers:

> "Your integration problem is actually caused by a weak understanding of functions."

The system then sends the learner back to the underlying concept.

This creates a root-cause learning system.

Example:

```text
CALCULUS
    │
    ├── Derivatives       82%
    │
    └── Integrals         38%
             │
             ↓
      Fundamental
        Theorem            22%
             │
             ↓
      ⚠️ ROOT CAUSE
      Area-under-curve
      understanding
```

---

# 7. Missions

Learning should happen through missions rather than traditional course modules.

Different concepts can use different mission formats.

### 🧠 Learn

The AI explains a new concept in a personalized way.

### ⚔️ Challenge

The learner answers questions to demonstrate understanding.

### 🎤 Speak

The learner answers using their voice.

### 👂 Listen

The learner listens to audio and demonstrates comprehension.

### 🧩 Build

The learner constructs a sentence, solution, code snippet, equation, etc.

### 🔎 Discover

The learner explores a concept through an interactive activity.

### 🗣️ Roleplay

The learner has an AI-powered conversation based on a real-world scenario.

### 🏆 Boss Battle

A mixed assessment covering multiple concepts to determine whether the learner is actually ready to progress.

### 🔁 Revisit

Previously learned concepts are resurfaced through spaced repetition.

---

# 8. Multimodal Learning

The system should not be limited to text.

Possible inputs include:

* Text
* Voice
* Images
* Audio
* Flashcards
* Sentences
* Interactive exercises
* Code
* Diagrams
* Real-world scenarios

Gemini can be used wherever possible to understand and evaluate these inputs.

For example, while learning Japanese:

### Flashcard

Show:

🍎

Learner says:

> りんご

Gemini evaluates the response.

### Speaking

Prompt:

> "Ask for a table for two at a Japanese restaurant."

The learner speaks.

Gemini evaluates:

* Meaning
* Vocabulary
* Grammar
* Pronunciation
* Confidence

### Listening

Gemini generates or provides an audio scenario.

The learner listens and answers questions.

### Image

Show a train station.

Ask:

> "Describe what you see in Japanese."

Gemini evaluates the response.

### Sentence Building

```text
[私は] [りんごを] [食べます]
```

The learner constructs the sentence and receives feedback.

---

# 9. AI Teaching Strategy

The system should learn **how the learner learns best**.

Different learners may respond better to different teaching methods.

Possible strategies:

* Technical explanation
* Simple explanation
* Analogy
* Visual explanation
* Example
* Socratic questioning
* Interactive exercise
* Code example
* Real-world scenario

For example:

```text
Learner Performance

Visual explanation     +12%
Analogy                 +4%
Text                    -3%
Interactive practice   +18%
```

The system learns:

> "Interactive practice works particularly well for this learner."

Future missions can then adapt accordingly.

---

# 10. "I Don't Understand"

Add a prominent:

### "I don't understand"

button.

When pressed, the AI should **change teaching strategy**, rather than simply repeat the same explanation.

For example:

### Attempt 1

Technical explanation.

### Attempt 2

Real-world analogy.

### Attempt 3

Visual explanation.

### Attempt 4

Interactive example.

### Attempt 5

Socratic questioning.

The system records which approach worked.

This means UNLOCK learns about the learner while teaching them.

---

# 11. Unlocking System

Each concept has a mastery level.

For example:

```text
Vocabulary
████████░░ 82%

Grammar
████░░░░░░ 44%

Speaking
█████░░░░░ 51%
```

When mastery reaches a required threshold, the next area becomes available.

Example:

```text
🔒 Restaurant Conversation

Requirements:

Vocabulary       ≥ 70%
Basic Grammar    ≥ 65%
Speaking         ≥ 50%
```

Once the learner satisfies the requirements:

```text
🔓 RESTAURANT CONVERSATION
```

The learner receives:

> NEW AREA DISCOVERED

This is the core game mechanic.

---

# 12. Learner Choice

The learner should not be forced into one path.

If multiple areas are available, UNLOCK presents choices.

Example:

## Two new paths unlocked

### 🗣️ Conversation District

Focus on speaking and real-world interactions.

Difficulty: ⭐⭐⭐

### ✍️ Writing District

Focus on sentence construction and grammar.

Difficulty: ⭐⭐

The learner chooses.

Their choices can also become part of the learner model.

If someone repeatedly chooses speaking challenges, the system learns that they may prefer conversational learning.

---

# 13. Boss Battles

After completing several related concepts, the learner can encounter a **Boss Battle**.

Example:

### 🐉 JAPANESE BEGINNER BOSS

The learner must complete several mixed tasks:

1. Understand spoken Japanese
2. Translate a phrase
3. Construct a sentence
4. Speak a response
5. Handle a real-world scenario

No individual question determines success.

The purpose is to test whether the learner can actually apply the knowledge.

If they pass:

> 🏆 AREA UNLOCKED

---

# 14. Personalized Worlds

The entire learning world can be generated around the learner's goal.

Someone says:

> "I want to learn Japanese for my Tokyo trip."

Their world could become:

```text
TOKYO TRIP

├── Greetings
├── Train Station 🚆
├── Restaurants 🍜
├── Shopping 🛍️
├── Asking Directions 🗺️
├── Hotel 🏨
└── Emergency Phrases 🚨
```

Someone else says:

> "I want to learn Japanese because I watch anime."

Their world could become:

```text
ANIME JAPANESE

├── Casual Speech
├── Expressions
├── Emotions
├── Character Dialogue
├── Slang
└── Listening
```

The underlying learning engine stays the same, but the learning world changes according to the learner's goal.

---

# 15. Example Learning Flow

A complete user journey could look like this:

### Step 1: Choose a goal

> "I want to learn Japanese for my Tokyo trip."

### Step 2: AI creates the initial knowledge world

The learner starts with a small unlocked area.

### Step 3: Adaptive diagnostic

Instead of giving the learner a fixed 20-question test, Gemini dynamically asks questions until it has enough evidence about the learner's knowledge.

If the learner demonstrates mastery:

> Skip it.

If they struggle:

> Investigate further.

If their answer reveals a misconception:

> Generate a diagnostic follow-up.

### Step 4: First mission

The learner completes an interactive mission.

### Step 5: Gemini evaluates the result

Gemini identifies:

* Correctness
* Knowledge level
* Misconceptions
* Confidence
* Preferred learning approach

### Step 6: Deterministic learner engine updates mastery

The application updates the learner's knowledge state.

### Step 7: AI recommends the next action

Gemini considers the updated learner state and recommends the most useful next mission.

### Step 8: New territory unlocks

If the learner has met the prerequisites:

> 🔓 NEW AREA DISCOVERED

### Step 9: Learner chooses their next path

They can continue with conversation, grammar, vocabulary, culture, etc.

### Step 10: Boss Battle

After enough progress, the learner completes a mixed assessment.

### Step 11: Map evolves

The learner's world visibly expands as their knowledge expands.

---

# 16. The Most Important Product Principle

Do not make Gemini responsible for the entire application state.

Separate responsibilities.

## Your application owns:

* XP
* Mastery
* Prerequisites
* Unlocks
* Progress
* Streaks
* Mission completion
* Knowledge graph
* Learner state
* Game state

## Gemini owns:

* Generating missions
* Evaluating open-ended answers
* Identifying misconceptions
* Generating explanations
* Generating examples
* Creating roleplays
* Analyzing multimodal inputs
* Recommending learning strategies
* Recommending what the learner should do next

The architecture becomes:

```text
             REACT APP
                 │
      ┌──────────┼──────────┐
      ↓          ↓          ↓
     MAP      MISSIONS    PROFILE
      │          │
      └────┬─────┘
           ↓
      APP LEARNING ENGINE
           │
      ┌────┴─────┐
      ↓          ↓
KNOWLEDGE    LEARNER
GRAPH        STATE
      │          │
      └────┬─────┘
           ↓
         GEMINI
           │
     ┌─────┼─────┐
     ↓     ↓     ↓
 GENERATE EVALUATE ADAPT
 MISSION   ANSWER   PATH
```

The application remains deterministic and reliable, while Gemini provides the intelligence and personalization.

---

# 17. Google Gemini Integration

Google Gemini should be deeply integrated throughout the experience.

Potential uses:

### Gemini

* Generate personalized learning content
* Generate missions
* Generate explanations
* Evaluate text responses
* Evaluate voice responses
* Analyze images
* Create roleplay scenarios
* Detect misconceptions
* Generate follow-up questions
* Adapt explanations
* Recommend next learning actions
* Generate personalized examples
* Generate real-world scenarios
* Evaluate free-form answers

Use structured outputs where possible so Gemini returns predictable data that the application can use to update the learner state.

Example:

```json
{
  "concept": "sentence_formation",
  "correct": false,
  "mastery_delta": -3,
  "misconception": "particle_usage",
  "confidence": 0.82,
  "recommended_action": "reinforce_particles",
  "unlock": false
}
```

---

# 18. React Application

The final deliverable is a deployable React application.

Potential stack:

* React
* TypeScript
* Modern CSS/UI framework
* Gemini API
* Firebase or lightweight persistence if required
* Serverless/backend layer for Gemini API calls

Core screens:

### 1. Onboarding

Choose subject and learning goal.

### 2. World / Map

Shows unlocked, locked, and hidden areas.

### 3. Mission

The learner completes the current activity.

### 4. AI Coach

Provides explanations, hints, feedback and recommendations.

### 5. Learner Profile

Shows mastery, confidence, strengths and weaknesses.

### 6. Knowledge Graph

Shows how concepts connect.

### 7. Mission Complete

Shows results, XP and newly unlocked areas.

### 8. Boss Battle

Mixed assessment covering multiple concepts.

---

# 19. Visual Design

The interface should feel like an **explorable game world**, not an LMS.

The learner should immediately understand:

* Where they are
* What they have mastered
* What is currently available
* What is locked
* What they can unlock next
* Why something is locked
* Which path they can take

Use:

🟢 Mastered
🟡 Developing
🔴 Needs attention
🔒 Locked
✨ Newly discovered

The map does not need to literally be a GTA-style geographic map. It can be a connected level system, world map, branching graph, or stylized progression landscape.

The important mechanic is:

> **Knowledge unlocks territory.**

---

# 20. Core Demo Scenario

The hackathon demo should tell the story of one learner.

### Opening

> "Meet Alex. Alex wants to learn Japanese."

The learner starts with a small area.

### Diagnostic

The AI discovers:

```text
Vocabulary       68%
Grammar          41%
Listening        55%
Speaking         32%
```

The learner believes they are good at grammar.

But the system discovers that they repeatedly confuse a specific grammar concept.

### AI Diagnosis

> "Your biggest blocker isn't vocabulary. It's understanding particles."

### Adaptive Mission

Gemini generates a short interactive mission focused specifically on the learner's misconception.

The learner completes it.

### Voice Challenge

The learner speaks a sentence.

Gemini evaluates the response.

### Updated State

```text
Particles

Before
████░░░░░░ 41%

After
███████░░░ 73%
```

### Unlock

The system says:

> 🔓 NEW AREA DISCOVERED
> **Restaurant Conversations**

The map expands.

The learner now chooses:

> 🗣️ Conversation

or

> ✍️ Writing

The learner chooses conversation.

The AI generates a restaurant roleplay.

The learner speaks with the AI.

The system evaluates the interaction.

### Final Moment

The learner completes the mission.

The world expands again.

The pitch becomes:

> **"The learner didn't just complete a lesson. The AI understood what they struggled with, changed the lesson, measured the improvement, and unlocked the next part of their world."**

---

# 21. The Core Differentiator

Traditional learning:

```text
Course
  ↓
Lesson
  ↓
Quiz
  ↓
Next Lesson
```

UNLOCK:

```text
Learner
   ↓
Observe
   ↓
Understand
   ↓
Diagnose
   ↓
Personalize
   ↓
Practice
   ↓
Evaluate
   ↓
Update Knowledge State
   ↓
Unlock
   ↓
Choose Next Path
   ↓
Repeat
```

Traditional learning gives everyone the same map.

**UNLOCK builds a different world for every learner.**

---

# 22. One-Line Pitch

> **UNLOCK is an AI-powered learning world where your knowledge determines what you can explore next.**

Alternative:

> **Don't follow a curriculum. Unlock your own.**

Alternative:

> **Your knowledge is the progression system.**

---

# 23. The Ultimate Product Loop

```text
          LEARNER
             ↓
        Take Mission
             ↓
       Multimodal Input
     🎤 📷 🃏 ⌨️ 🎧
             ↓
           GEMINI
             ↓
      Understand Response
             ↓
      Detect Knowledge Gap
             ↓
       Update Learner State
             ↓
      Determine Next Action
             ↓
       Check Prerequisites
             ↓
       ┌─────┴─────┐
       ↓           ↓
    Continue     UNLOCK
       ↓           ↓
    Mission      New Area
       │           │
       └─────┬─────┘
             ↓
        Choose Path
             ↓
        New Mission
             ↓
           REPEAT
```

**The learner gets smarter.
The AI gets a better model of the learner.
The world gets bigger.**
