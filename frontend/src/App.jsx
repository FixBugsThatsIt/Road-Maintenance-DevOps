import { useEffect, useState } from "react";
import "./App.css";
import { apiUrl } from "./api";

import Login from "./components/Login";
import Register from "./components/Register";
import ReportIssue from "./components/ReportIssue";
import CitizenDashboard from "./components/CitizenDashboard";
import AdminDashboard from "./components/AdminDashboard";
import StaffDashboard from "./components/StaffDashboard";

function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [view, setView] = useState("home");
  const [authNotice, setAuthNotice] = useState("");
  const [postLoginTarget, setPostLoginTarget] = useState(null);

  // ROAD PROBLEMS WITH CORRECT PHOTOGRAPHS

  const roadProblems = [
    {
      title: "Potholes",
      description:
        "Damaged roads surfaces and potholes that create unsafe driving conditions.",
      image:
        "https://images.unsplash.com/photo-1730674337922-0bf08006a66a?auto=format&fit=crop&w=800&q=85",
    },
    {
      title: "Road Cracks",
      description:
        "Visible cracks and damaged asphalt that can gradually lead to serious road failures.",
      image:
        "https://images.unsplash.com/photo-1741996951019-a041d0477c82?auto=format&fit=crop&w=800&q=85",
    },
    {
      title: "Waterlogging",
      description:
        "Water accumulation on roads that affects visibility and creates accident risks.",
      image:
        "https://images.unsplash.com/photo-1722957425155-b7fe4177b9ce?auto=format&fit=crop&w=800&q=85",
    },
    {
      title: "Damaged Streetlights",
      description:
        "Poorly illuminated roads that reduce visibility during nighttime travel.",
      image:
        "https://images.unsplash.com/photo-1786103232075-9c6dc8af9b4a?auto=format&fit=crop&w=800&q=85",
    },
  ];

  // HOW SMARTROAD WORKS

  const steps = [
    {
      number: "01",
      title: "Report and manage an Issue",
      description:
        "Capture a photograph of the road problem and submit it through SmartRoad.",
    },
    {
      number: "02",
      title: "Add Location",
      description:
        "Provide the road location and select the category of the reported issue.",
    },
    {
      number: "03",
      title: "AI future Detection",
      description:
        "AI-assisted image analysis helps identify and classify road damage.",
    },
    {
      number: "04",
      title: "Track Progress",
      description:
        "Monitor the reported issue and check its resolution status through the dashboard.",
    },
  ];

  // ROLE-BASED DASHBOARD NAVIGATION

  const getDashboardViewForRole = (role) => {
    if (role === "admin") return "admin-dashboard";
    if (role === "staff") return "staff-dashboard";
    return "citizen-dashboard";
  };

  // RESTORE ACTIVE SESSION

  useEffect(() => {
    let cancelled = false;

    const checkSession = async () => {
      try {
        const response = await fetch(apiUrl("/api/auth/me"), {
          credentials: "include",
        });

        if (response.ok) {
          const data = await response.json();

          if (!cancelled && data.user) {
            setUser(data.user);
            setView(getDashboardViewForRole(data.user.role));
          }
        }
      } catch (error) {
        console.error("Session check failed:", error);
      } finally {
        if (!cancelled) {
          setAuthChecked(true);
        }
      }
    };

    checkSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // LOGIN REDIRECTION

  const requireLoginThen = (targetView, noticeText) => {
    setAuthNotice(noticeText);
    setPostLoginTarget(targetView);
    setView("login");
  };

  // OPEN DASHBOARD

  const handleOpenDashboard = () => {
    if (!user) {
      requireLoginThen(
        "dashboard",
        "Please sign in to access Your SmartRoad dashboard."
      );
      return;
    }

    setView(getDashboardViewForRole(user.role));
  };

  // OPEN REPORT PAGE

  const handleOpenReport = () => {
    if (!user) {
      requireLoginThen(
        "report",
        "Please sign in to report a road issue and track its status."
      );
      return;
    }

    if (user.role !== "citizen") {
      setView(getDashboardViewForRole(user.role));
      return;
    }

    setView("report");
  };

  // LOGIN SUCCESS

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    setAuthNotice("");

    const target = postLoginTarget;
    setPostLoginTarget(null);

    if (target === "report" && loggedInUser.role === "citizen") {
      setView("report");
      return;
    }

    setView(getDashboardViewForRole(loggedInUser.role));
  };

  // LOGOUT

  const handleLogout = async () => {
    try {
      await fetch(apiUrl("/api/auth/logout"), {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setUser(null);
      setPostLoginTarget(null);
      setAuthNotice("");
      setView("home");
    }
  };

  // SESSION EXPIRED

  const handleSessionExpired = () => {
    setUser(null);

    requireLoginThen(
      "dashboard",
      "Your session has expired. Please sign in again."
    );
  };

  // LOGIN PAGE

  if (view === "login") {
    return (
      <Login
        notice={authNotice}
        onRegister={() => {
          setAuthNotice("");
          setView("register");
        }}
        onBack={() => {
          setAuthNotice("");
          setPostLoginTarget(null);
          setView("home");
        }}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  // REGISTER PAGE

  if (view === "register") {
    return (
      <Register
        onLogin={() => {
          setAuthNotice("");
          setView("login");
        }}
        onRegistered={() => {
          setAuthNotice("The account created successfully! Please sign in.");
          setView("login");
        }}
        onBack={() => {
          setAuthNotice("");
          setView("home");
        }}
      />
    );
  }

  // REPORT ISSUE PAGE

  if (view === "report") {
    if (!user) {
      return (
        <Login
          notice="Please sign in to report a road issue."
          onRegister={() => setView("register")}
          onBack={() => setView("home")}
          onLoginSuccess={handleLoginSuccess}
        />
      );
    }

    if (user.role !== "citizen") {
      return (
        <div className="access-denied">
          <h2>Access Restricted</h2>
          <p>Only citizens can submit road issue reports.</p>
          <button
            type="button"
            onClick={() => setView(getDashboardViewForRole(user.role))}
          >
            Go to Dashboard
          </button>
        </div>
      );
    }

    return (
      <ReportIssue
        user={user}
        onBack={() => setView("citizen-dashboard")}
        onViewDashboard={() => setView("citizen-dashboard")}
        onSessionExpired={handleSessionExpired}
      />
    );
  }

  // CITIZEN DASHBOARD

  if (view === "citizen-dashboard") {
    if (!user) {
      return (
        <Login
          notice="Please sign in to view your Citizen Dashboard."
          onRegister={() => setView("register")}
          onBack={() => setView("home")}
          onLoginSuccess={handleLoginSuccess}
        />
      );
    }

    if (user.role === "admin") {
      return (
        <AdminDashboard
          user={user}
          onBack={() => setView("home")}
          onLogout={handleLogout}
          onSessionExpired={handleSessionExpired}
        />
      );
    }

    if (user.role === "staff") {
      return (
        <StaffDashboard
          user={user}
          onBack={() => setView("home")}
          onLogout={handleLogout}
          onSessionExpired={handleSessionExpired}
        />
      );
    }

    return (
      <CitizenDashboard
        user={user}
        onBack={() => setView("home")}
        onReport={() => setView("report")}
        onLogout={handleLogout}
        onSessionExpired={handleSessionExpired}
      />
    );
  }

  // ADMIN DASHBOARD

  if (view === "admin-dashboard") {
    if (!user) {
      return (
        <Login
          notice="Please sign in with an administrator account."
          onRegister={() => setView("register")}
          onBack={() => setView("home")}
          onLoginSuccess={handleLoginSuccess}
        />
      );
    }

    if (user.role !== "admin") {
      setView(getDashboardViewForRole(user.role));
      return null;
    }

    return (
      <AdminDashboard
        user={user}
        onBack={() => setView("home")}
        onLogout={handleLogout}
        onSessionExpired={handleSessionExpired}
      />
    );
  }

  // STAFF DASHBOARD

  if (view === "staff-dashboard") {
    if (!user) {
      return (
        <Login
          notice="Please sign in with a maintenance staff account."
          onRegister={() => setView("register")}
          onBack={() => setView("home")}
          onLoginSuccess={handleLoginSuccess}
        />
      );
    }

    if (user.role !== "staff") {
      setView(getDashboardViewForRole(user.role));
      return null;
    }

    return (
      <StaffDashboard
        user={user}
        onBack={() => setView("home")}
        onLogout={handleLogout}
        onSessionExpired={handleSessionExpired}
      />
    );
  }

  // WELCOME PAGE

  return (
    <div className="app">

      {/* NAVBAR */}

      <nav className="navbar">
        <div className="logo">
          Smart<span>Road.</span>
        </div>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#problems">Road Problems</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#about">About Us</a>
        </div>

        <div className="nav-buttons">
          {!authChecked ? (
            <button type="button" className="btn-outline" disabled>
              Loading...
            </button>
          ) : user ? (
            <>
              <span className="nav-user-pill">
                {user.name}
                <span className="nav-role-badge">{user.role}</span>
              </span>

              <button
                type="button"
                className="btn-outline"
                onClick={handleOpenDashboard}
              >
                {user.role === "admin"
                  ? "Admin Panel"
                  : user.role === "staff"
                    ? "Staff Portal"
                    : "Dashboard"}
              </button>

              {user.role === "citizen" && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleOpenReport}
                >
                  + Report Issue
                </button>
              )}

              <button
                type="button"
                className="btn-logout"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  setAuthNotice("");
                  setPostLoginTarget(null);
                  setView("login");
                }}
              >
                Login
              </button>

              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setAuthNotice("");
                  setPostLoginTarget(null);
                  setView("register");
                }}
              >
                Register
              </button>
            </>
          )}
        </div>
      </nav>

      {/* HERO SECTION */}

      <section className="hero" id="home">
        <div className="hero-content">
          <div className="hero-tag">
            Intelligent Road Safety Platform
          </div>

          <h1>
            Building Safer Roads,
            <br />
            One Report at a <span>Time.</span>
          </h1>

          <p>
            SmartRoad empowers citizens to report road damages, identify
            potential hazards using AI-assisted analysis, and track road
            maintenance progress. Together, let&apos;s make every journey safer.
          </p>

          <div className="hero-buttons">
            <button
              type="button"
              className="btn-white"
              onClick={handleOpenReport}
            >
              Report a Road Issue →
            </button>

            <button
              type="button"
              className="btn-transparent"
              onClick={() =>
                document
                  .getElementById("how-it-works")
                  .scrollIntoView({ behavior: "smooth" })
              }
            >
              How It Works
            </button>
          </div>
        </div>
      </section>

      {/* STATISTICS */}

      <section className="stats-section">
        <div className="stats-container">
          <div className="stat-card">
            <h2>24/7</h2>
            <p>Issue Reporting</p>
          </div>

          <div className="stat-card">
            <h2>AI</h2>
            <p>Smart Detection</p>
          </div>

          <div className="stat-card">
            <h2>100%</h2>
            <p>Citizen Participation</p>
          </div>

          <div className="stat-card">
            <h2>One</h2>
            <p>Safer Road Mission</p>
          </div>
        </div>
      </section>

      {/* ROAD PROBLEMS */}

      <section className="section" id="problems">
        <div className="section-heading">
          <h2>Road Problems We Address</h2>

          <p>
            Identify and report common road infrastructure problems to help
            create safer communities.
          </p>
        </div>

        <div className="problem-grid">
          {roadProblems.map((problem, index) => (
            <div className="problem-card" key={index}>
              <img
                src={problem.image}
                alt={problem.title}
                loading="lazy"
              />

              <div className="problem-info">
                <h3>{problem.title}</h3>
                <p>{problem.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}

      <section className="section steps-section" id="how-it-works">
        <div className="section-heading">
          <h2>How SmartRoad Works</h2>

          <p>
            A simple process that connects citizens, technology and road safety.
          </p>
        </div>

        <div className="steps-grid">
          {steps.map((step, index) => (
            <div className="step-card" key={index}>
              <div className="step-number">{step.number}</div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ABOUT SECTION */}

      <section className="section" id="about">
        <div className="section-heading">
          <h2>Making Every Road Safer</h2>

          <p>
            SmartRoad is a software-based road safety reporting platform that
            brings citizens and technology together. By combining image-based
            reporting, AI-assisted detection and digital issue tracking, we aim
            to make road maintenance more transparent and efficient.
          </p>
        </div>
      </section>

      {/* CALL TO ACTION */}

      <section className="cta-section">
        <h2>Your Report Can Make a Difference!</h2>

        <p>
          Spotted a pothole or damaged road? Report it today and become a part
          of safer roads.
        </p>

        <button
          type="button"
          className="btn-white"
          onClick={handleOpenReport}
        >
          Report a Road Issue →
        </button>
      </section>

      {/* FOOTER */}

      <footer className="footer">
        <div className="footer-content">
          <div>
            <h3>SmartRoad.</h3>

            <p>
              Intelligent Road Safety Platform.
              <br />
              Building safer roads through technology.
            </p>
          </div>

          <div>
            <h3>Quick Links</h3>

            <p><a href="#home">Home</a></p>
            <p><a href="#problems">Road Problems</a></p>
            <p><a href="#how-it-works">How It Works</a></p>
          </div>

          <div>
            <h3>Our Mission</h3>

            <p>Citizen Participation</p>
            <p>AI-Assisted Detection</p>
            <p>Road Safety Awareness</p>
          </div>
        </div>

        <div className="footer-bottom">
          © 2026 SmartRoad. All Rights Reserved.
        </div>
      </footer>

    </div>
  );
}

export default App;