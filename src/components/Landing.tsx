type Course = {
  id: string;
  title: string;
  description: string;
  price: number;
  lessons: number;
  hours: number;
  tag: string;
};

const COURSES: Course[] = [
  {
    id: "c1",
    title: "Mental Health First Response",
    description:
      "Recognise the signs of a mental health crisis and learn the first steps to take.",
    price: 49,
    lessons: 12,
    hours: 3,
    tag: "Beginner",
  },
  {
    id: "c2",
    title: "De-escalation Techniques",
    description:
      "Practical communication skills for calming tense or high-risk conversations.",
    price: 79,
    lessons: 16,
    hours: 5,
    tag: "Intermediate",
  },
  {
    id: "c3",
    title: "Supporting Colleagues at Work",
    description:
      "Build a supportive workplace culture and know when and how to escalate.",
    price: 59,
    lessons: 10,
    hours: 4,
    tag: "Beginner",
  },
  {
    id: "c4",
    title: "Emergency Protocols & Referral",
    description:
      "Know your emergency options, documentation duties and referral pathways.",
    price: 99,
    lessons: 20,
    hours: 7,
    tag: "Advanced",
  },
];

const FEATURES = [
  {
    title: "Interactive scenarios",
    text: "Practise real situations in video.",
  },
  {
    title: "Expert-designed",
    text: "Content built with clinical professionals.",
  },
  { title: "Team ready", text: "Train your whole organisation at once." },
];

type Props = {
  appName: string;
  onLoginClick: () => void;
};

export default function Landing({ appName, onLoginClick }: Props) {
  return (
    <div className="landing">
      <header className="topbar">
        <span className="topbar-brand">{appName}</span>
        <button className="btn btn-primary btn-sm" onClick={onLoginClick}>
          Log in
        </button>
      </header>

      <section className="landing-hero">
        <h1>Prepare your team for the moments that matter</h1>
        <p>
          Professional mental health training courses with interactive video
          practice.
        </p>
        <a className="btn btn-primary" href="#courses">
          Browse courses
        </a>
      </section>

      <section className="landing-features">
        {FEATURES.map((f) => (
          <div key={f.title} className="landing-feature">
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </div>
        ))}
      </section>

      <section id="courses" className="landing-courses">
        <h2>Our courses</h2>
        <div className="course-grid">
          {COURSES.map((c) => (
            <article key={c.id} className="course-card">
              <span className="course-tag">{c.tag}</span>
              <h3>{c.title}</h3>
              <p>{c.description}</p>
              <p className="course-meta">
                {c.lessons} lessons · {c.hours} hours
              </p>
              <div className="course-footer">
                <span className="course-price">${c.price}</span>
                {/* Fake purchase: sends the user to log in first */}
                <button
                  className="btn btn-primary btn-sm"
                  onClick={onLoginClick}
                >
                  Buy now
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="landing-footer">
        © {new Date().getFullYear()} {appName}
      </footer>
    </div>
  );
}
