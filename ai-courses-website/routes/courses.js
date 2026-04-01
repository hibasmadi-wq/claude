const express = require('express');
const router = express.Router();

// In-memory course data (swap for a database in production)
const courses = [
  {
    id: 'ai-fundamentals',
    title: 'AI Fundamentals Bootcamp',
    subtitle: 'From Zero to AI Hero',
    description: 'A comprehensive introduction to artificial intelligence, machine learning, and neural networks. Perfect for beginners with no prior experience.',
    price: 297,
    currency: 'usd',
    duration: '6 weeks',
    level: 'Beginner',
    category: 'Foundation',
    image: '/images/course-ai-fundamentals.svg',
    color: '#6366f1',
    features: [
      '24 hours of video content',
      'Hands-on Python projects',
      'Certificate of completion',
      'Lifetime access',
      'Community Discord access',
      '1-on-1 mentor sessions (2x)'
    ],
    curriculum: [
      { week: 1, topic: 'Introduction to AI & Machine Learning' },
      { week: 2, topic: 'Python for Data Science' },
      { week: 3, topic: 'Neural Networks Basics' },
      { week: 4, topic: 'Computer Vision & NLP' },
      { week: 5, topic: 'Building Real AI Projects' },
      { week: 6, topic: 'Deployment & Next Steps' }
    ],
    instructor: {
      name: 'Dr. Sarah Chen',
      title: 'AI Research Scientist',
      avatar: '/images/instructor-sarah.svg',
      bio: 'Former Google Brain researcher with 10+ years in AI. Published author and passionate educator.'
    },
    nextDates: ['2026-04-15', '2026-05-01', '2026-05-20', '2026-06-10'],
    enrolled: 1240,
    rating: 4.9,
    reviews: 386
  },
  {
    id: 'prompt-engineering',
    title: 'Prompt Engineering Mastery',
    subtitle: 'Unlock the Power of LLMs',
    description: 'Learn to craft expert prompts for ChatGPT, Claude, Gemini and other LLMs. Build AI-powered tools and automate your workflow.',
    price: 197,
    currency: 'usd',
    duration: '4 weeks',
    level: 'Intermediate',
    category: 'Generative AI',
    image: '/images/course-prompt.svg',
    color: '#8b5cf6',
    features: [
      '16 hours of video content',
      '50+ prompt templates',
      'Certificate of completion',
      'Lifetime access',
      'Private Slack community',
      'Weekly live Q&A calls'
    ],
    curriculum: [
      { week: 1, topic: 'Foundations of Prompt Engineering' },
      { week: 2, topic: 'Advanced Techniques & Chain-of-Thought' },
      { week: 3, topic: 'Building AI Workflows & Agents' },
      { week: 4, topic: 'Production Apps & Automation' }
    ],
    instructor: {
      name: 'Marcus Rodriguez',
      title: 'AI Product Strategist',
      avatar: '/images/instructor-marcus.svg',
      bio: 'Built 20+ AI-powered products used by 100k+ users. Consultant to Fortune 500 companies.'
    },
    nextDates: ['2026-04-10', '2026-04-28', '2026-05-15', '2026-06-02'],
    enrolled: 3180,
    rating: 4.8,
    reviews: 892,
    badge: 'Best Seller'
  },
  {
    id: 'ml-engineering',
    title: 'ML Engineering in Production',
    subtitle: 'Build & Deploy Real ML Systems',
    description: 'Advanced machine learning engineering: MLOps, model deployment, monitoring, and scaling AI systems in production environments.',
    price: 497,
    currency: 'usd',
    duration: '8 weeks',
    level: 'Advanced',
    category: 'Engineering',
    image: '/images/course-ml-eng.svg',
    color: '#ec4899',
    features: [
      '40 hours of video content',
      'Real-world capstone project',
      'Certificate of completion',
      'Lifetime access',
      'Job placement support',
      'Code review sessions (4x)',
      'Interview prep module'
    ],
    curriculum: [
      { week: 1, topic: 'ML System Design' },
      { week: 2, topic: 'Data Pipelines & Feature Engineering' },
      { week: 3, topic: 'Model Training at Scale' },
      { week: 4, topic: 'Experiment Tracking & MLflow' },
      { week: 5, topic: 'Model Serving & APIs' },
      { week: 6, topic: 'Monitoring & Observability' },
      { week: 7, topic: 'CI/CD for ML' },
      { week: 8, topic: 'Capstone Project' }
    ],
    instructor: {
      name: 'Priya Patel',
      title: 'Senior ML Engineer',
      avatar: '/images/instructor-priya.svg',
      bio: 'ML Engineering lead at a unicorn startup. Previously at Amazon and Netflix. Built systems handling billions of predictions daily.'
    },
    nextDates: ['2026-04-20', '2026-05-11', '2026-06-08'],
    enrolled: 680,
    rating: 4.9,
    reviews: 214
  },
  {
    id: 'ai-for-business',
    title: 'AI Strategy for Business Leaders',
    subtitle: 'Lead Your Organization into the AI Era',
    description: 'A practical, no-code course for executives and managers. Learn to identify AI opportunities, evaluate tools, and drive AI transformation.',
    price: 397,
    currency: 'usd',
    duration: '3 weeks',
    level: 'All Levels',
    category: 'Business',
    image: '/images/course-business.svg',
    color: '#f59e0b',
    features: [
      '12 hours of video content',
      'AI ROI calculator toolkit',
      'Certificate of completion',
      'Lifetime access',
      'Executive networking group',
      'Live case study workshops (3x)'
    ],
    curriculum: [
      { week: 1, topic: 'AI Landscape & Business Opportunities' },
      { week: 2, topic: 'Evaluating & Implementing AI Tools' },
      { week: 3, topic: 'Leading AI Transformation' }
    ],
    instructor: {
      name: 'James Whitfield',
      title: 'AI Business Consultant',
      avatar: '/images/instructor-james.svg',
      bio: 'Advised 100+ companies on AI strategy. Former McKinsey partner, keynote speaker at Davos and Web Summit.'
    },
    nextDates: ['2026-04-07', '2026-04-22', '2026-05-06', '2026-05-27'],
    enrolled: 2100,
    rating: 4.7,
    reviews: 541,
    badge: 'New'
  }
];

// All courses
router.get('/', (req, res) => {
  const { category, level } = req.query;
  let result = courses;
  if (category) result = result.filter(c => c.category.toLowerCase() === category.toLowerCase());
  if (level) result = result.filter(c => c.level.toLowerCase() === level.toLowerCase());
  res.json(result);
});

// Single course
router.get('/:id', (req, res) => {
  const course = courses.find(c => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json(course);
});

// All upcoming session dates across all courses (for calendar)
router.get('/calendar/sessions', (req, res) => {
  const events = [];
  courses.forEach(course => {
    course.nextDates.forEach(date => {
      events.push({
        id: `${course.id}-${date}`,
        courseId: course.id,
        title: course.title,
        date,
        color: course.color,
        price: course.price,
        level: course.level,
        duration: course.duration
      });
    });
  });
  events.sort((a, b) => new Date(a.date) - new Date(b.date));
  res.json(events);
});

module.exports = router;
