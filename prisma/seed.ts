import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/**
 * Fictional demonstration seed dataset for ALUMNEX.
 * All names, organizations, emails, and records are completely synthetic.
 */
async function main() {
  console.log("Seeding ALUMNEX synthetic database...");

  // 1. Institution
  const institution = await prisma.institution.upsert({
    where: { code: "AUR-INST" },
    update: {},
    create: {
      name: "Aurelia Institute of Technology & Sciences",
      code: "AUR-INST",
      domain: "alumnex.edu",
      location: "Bengaluru, India",
      website: "https://alumnex.edu",
    },
  });

  // 2. Departments
  const deptDefs = [
    { code: "CSE", name: "Computer Science & Engineering", headName: "Dr. Nandini Rao" },
    { code: "ECE", name: "Electronics & Communication", headName: "Dr. Arvind Kulkarni" },
    { code: "MECH", name: "Mechanical Engineering", headName: "Dr. Sanjay Deshmukh" },
    { code: "DS", name: "Data Science & AI", headName: "Dr. Meera Subramanian" },
  ];

  const depts: Record<string, { id: string; code: string; name: string }> = {};
  for (const d of deptDefs) {
    const dept = await prisma.department.upsert({
      where: { institutionId_code: { institutionId: institution.id, code: d.code } },
      update: {},
      create: {
        institutionId: institution.id,
        code: d.code,
        name: d.name,
        headName: d.headName,
      },
    });
    depts[d.code] = dept;
  }

  // 3. Skills
  const skillNames = [
    "TypeScript",
    "React",
    "Next.js",
    "Node.js",
    "Python",
    "PostgreSQL",
    "Docker",
    "Kubernetes",
    "AWS",
    "System Design",
    "Data Structures",
    "Machine Learning",
    "SQL",
    "Go",
    "Embedded C",
    "Verilog",
    "CAD",
    "Product Analytics",
  ];
  const skillsMap: Record<string, string> = {};
  for (const name of skillNames) {
    const s = await prisma.skill.upsert({
      where: { name },
      update: {},
      create: {
        name,
        category: ["Product Analytics", "System Design"].includes(name)
          ? "Core"
          : "Technical",
      },
    });
    skillsMap[name] = s.id;
  }

  const demoPasswordHash = await bcrypt.hash("Alumnex@2026", 10);

  // 4. Core Role Demo Users
  const superAdmin = await prisma.user.upsert({
    where: { email: "admin@alumnex.edu" },
    update: {},
    create: {
      institutionId: institution.id,
      email: "admin@alumnex.edu",
      passwordHash: demoPasswordHash,
      fullName: "Vikramaditya Menon",
      role: "SUPER_ADMIN",
      isVerified: true,
    },
  });

  const tpoUser = await prisma.user.upsert({
    where: { email: "tpo@alumnex.edu" },
    update: {},
    create: {
      institutionId: institution.id,
      email: "tpo@alumnex.edu",
      passwordHash: demoPasswordHash,
      fullName: "Dr. Kavita Sharma",
      role: "TPO",
      isVerified: true,
    },
  });

  const coordinatorUser = await prisma.user.upsert({
    where: { email: "coordinator@alumnex.edu" },
    update: {},
    create: {
      institutionId: institution.id,
      departmentId: depts.CSE.id,
      email: "coordinator@alumnex.edu",
      passwordHash: demoPasswordHash,
      fullName: "Prof. Rohan Iyer",
      role: "COORDINATOR",
      isVerified: true,
    },
  });

  // 5. Students
  const studentDefs = [
    {
      email: "student@alumnex.edu",
      fullName: "Ananya Verma",
      regNo: "AUR2023CSE014",
      dept: "CSE",
      course: "B.Tech Computer Science",
      gradYear: 2027,
      cgpa: 8.92,
      activeBacklogs: 0,
      readiness: 88,
      placementStatus: "INTERVIEWING",
      skills: ["TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "System Design", "Data Structures"],
      bio: "Final-year CSE student focused on distributed backend systems, accessible web architecture, and developer tooling.",
    },
    {
      email: "kabir.singh@alumnex.edu",
      fullName: "Kabir Singhania",
      regNo: "AUR2023CSE028",
      dept: "CSE",
      course: "B.Tech Computer Science",
      gradYear: 2027,
      cgpa: 7.45,
      activeBacklogs: 0,
      readiness: 72,
      placementStatus: "SEEKING",
      skills: ["Python", "SQL", "Node.js", "Docker"],
      bio: "Backend enthusiast building API platforms and cloud-native services.",
    },
    {
      email: "diya.nair@alumnex.edu",
      fullName: "Diya Nair",
      regNo: "AUR2023DS007",
      dept: "DS",
      course: "B.Tech Data Science & AI",
      gradYear: 2027,
      cgpa: 9.18,
      activeBacklogs: 0,
      readiness: 93,
      placementStatus: "PLACED",
      skills: ["Python", "Machine Learning", "SQL", "PostgreSQL", "Product Analytics"],
      bio: "Applied ML researcher specializing in forecasting and NLP pipelines.",
    },
    {
      email: "arjun.mehta@alumnex.edu",
      fullName: "Arjun Mehta",
      regNo: "AUR2023ECE019",
      dept: "ECE",
      course: "B.Tech Electronics",
      gradYear: 2027,
      cgpa: 6.4,
      activeBacklogs: 1,
      readiness: 58,
      placementStatus: "SEEKING",
      skills: ["Embedded C", "Verilog", "Python"],
      bio: "Hardware-software co-design student exploring low-power IoT systems.",
    },
  ];

  const students: Record<string, { id: string; userId: string }> = {};

  for (const s of studentDefs) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: {
        institutionId: institution.id,
        departmentId: depts[s.dept].id,
        email: s.email,
        passwordHash: demoPasswordHash,
        fullName: s.fullName,
        role: "STUDENT",
        isVerified: true,
      },
    });

    const profile = await prisma.studentProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        departmentId: depts[s.dept].id,
        registrationNumber: s.regNo,
        course: s.course,
        graduationYear: s.gradYear,
        currentSemester: 7,
        cgpa: s.cgpa,
        activeBacklogs: s.activeBacklogs,
        totalBacklogs: s.activeBacklogs,
        bio: s.bio,
        careerInterests: "Software Engineering, Cloud Systems, Product Engineering",
        location: "Bengaluru, India",
        linkedinUrl: "https://linkedin.com/in/example-student",
        githubUrl: "https://github.com/example-student",
        readinessScore: s.readiness,
        placementStatus: s.placementStatus,
      },
    });

    for (const sk of s.skills) {
      await prisma.studentSkill.upsert({
        where: {
          studentId_skillId: { studentId: profile.id, skillId: skillsMap[sk] },
        },
        update: {},
        create: {
          studentId: profile.id,
          skillId: skillsMap[sk],
          proficiency: "ADVANCED",
        },
      });
    }

    students[s.email] = { id: profile.id, userId: user.id };
  }

  // Enrich primary demo student profile
  const primaryStudentId = students["student@alumnex.edu"].id;
  const existingProjects = await prisma.project.count({
    where: { studentId: primaryStudentId },
  });
  if (existingProjects === 0) {
    await prisma.project.createMany({
      data: [
        {
          studentId: primaryStudentId,
          title: "Chronos Distributed Scheduler",
          description:
            "Fault-tolerant cron and delayed job scheduler built with PostgreSQL advisory locks, Node.js workers, and structured telemetry.",
          techStack: "TypeScript, Node.js, PostgreSQL, Docker",
          repoUrl: "https://github.com/example/chronos-scheduler",
          startDate: "Jan 2026",
          endDate: "May 2026",
        },
        {
          studentId: primaryStudentId,
          title: "LedgerPulse Financial UI",
          description:
            "Real-time treasury reconciliation interface with keyboard-first navigation, CSV imports, and audit history.",
          techStack: "Next.js, React, Tailwind CSS, Prisma",
          repoUrl: "https://github.com/example/ledgerpulse",
          startDate: "Aug 2025",
          endDate: "Nov 2025",
        },
      ],
    });

    await prisma.internship.create({
      data: {
        studentId: primaryStudentId,
        company: "Veridian Cloud Labs (Fictional)",
        role: "Software Engineering Intern",
        location: "Bengaluru (Hybrid)",
        startDate: "May 2026",
        endDate: "Jul 2026",
        description:
          "Reduced dashboard API p95 latency by 38% via indexed query rewrites and built automated Playwright regression checks.",
      },
    });

    await prisma.certification.create({
      data: {
        studentId: primaryStudentId,
        title: "AWS Certified Cloud Practitioner",
        issuer: "Amazon Web Services",
        issueDate: "Mar 2026",
      },
    });

    await prisma.education.create({
      data: {
        studentId: primaryStudentId,
        institution: "Aurelia Institute of Technology & Sciences",
        degree: "B.Tech",
        field: "Computer Science & Engineering",
        startYear: 2023,
        endYear: 2027,
        score: "8.92 CGPA",
      },
    });

    await prisma.resume.create({
      data: {
        studentId: primaryStudentId,
        title: "Software Engineer — Campus 2027",
        template: "EDITORIAL",
        version: 2,
        isPrimary: true,
        summary:
          "Final-year Computer Science student with internship experience in full-stack TypeScript systems, PostgreSQL optimization, and reliable API design.",
        contentJson: JSON.stringify({
          headline: "Full-Stack & Systems Engineer",
          email: "student@alumnex.edu",
          phone: "+91 90000 00000",
          location: "Bengaluru, India",
          highlights: [
            "Reduced API p95 latency by 38% during summer internship at Veridian Cloud Labs",
            "Built Chronos Distributed Scheduler handling 12k synthetic jobs/hour",
            "Department Top 10% academic standing (8.92 CGPA, 0 active backlogs)",
          ],
        }),
      },
    });
  }

  // 6. Companies & Recruiters
  const northstar = await prisma.company.upsert({
    where: { name: "Northstar Systems" },
    update: {},
    create: {
      name: "Northstar Systems",
      industry: "Enterprise Software",
      website: "https://northstar.example",
      location: "Bengaluru, India",
      size: "1,000–5,000",
      description:
        "Fictional enterprise infrastructure company building distributed data platforms and observability suites.",
      verificationStatus: "VERIFIED",
    },
  });

  const meridian = await prisma.company.upsert({
    where: { name: "Meridian Quantitative" },
    update: {},
    create: {
      name: "Meridian Quantitative",
      industry: "FinTech & Analytics",
      website: "https://meridian.example",
      location: "Mumbai, India",
      size: "500–1,000",
      description:
        "Fictional financial technology group specializing in risk engines and real-time analytics.",
      verificationStatus: "VERIFIED",
    },
  });

  const solisPending = await prisma.company.upsert({
    where: { name: "Solis Robotics" },
    update: {},
    create: {
      name: "Solis Robotics",
      industry: "Autonomous Systems",
      website: "https://solis.example",
      location: "Hyderabad, India",
      size: "100–500",
      description:
        "Fictional robotics venture awaiting TPO verification for the 2026–27 campus cycle.",
      verificationStatus: "PENDING",
    },
  });

  const recruiterUser = await prisma.user.upsert({
    where: { email: "recruiter@alumnex.edu" },
    update: {},
    create: {
      institutionId: institution.id,
      email: "recruiter@alumnex.edu",
      passwordHash: demoPasswordHash,
      fullName: "Priya Krishnan",
      role: "RECRUITER",
      isVerified: true,
    },
  });

  const recruiterProfile = await prisma.recruiterProfile.upsert({
    where: { userId: recruiterUser.id },
    update: {},
    create: {
      userId: recruiterUser.id,
      companyId: northstar.id,
      designation: "Senior Technical Recruiter",
      verificationStatus: "APPROVED",
    },
  });

  const pendingRecUser = await prisma.user.upsert({
    where: { email: "pending.recruiter@solis.example" },
    update: {},
    create: {
      institutionId: institution.id,
      email: "pending.recruiter@solis.example",
      passwordHash: demoPasswordHash,
      fullName: "Siddharth Rao",
      role: "RECRUITER",
      isVerified: false,
    },
  });

  await prisma.recruiterProfile.upsert({
    where: { userId: pendingRecUser.id },
    update: {},
    create: {
      userId: pendingRecUser.id,
      companyId: solisPending.id,
      designation: "University Relations Lead",
      verificationStatus: "PENDING",
    },
  });

  // 7. Alumni
  const alumniDefs = [
    {
      email: "alumni@alumnex.edu",
      fullName: "Raghavendra Joshi",
      dept: "CSE",
      gradYear: 2020,
      degree: "B.Tech CSE",
      company: "Northstar Systems",
      designation: "Staff Software Engineer",
      industry: "Enterprise Software",
      location: "Bengaluru, India",
      status: "VERIFIED",
      bio: "Leading core storage infrastructure teams. Happy to mentor students on distributed systems, architecture interviews, and career navigation.",
    },
    {
      email: "sneha.kapoor@alumnex.edu",
      fullName: "Sneha Kapoor",
      dept: "DS",
      gradYear: 2019,
      degree: "B.Tech Data Science",
      company: "Meridian Quantitative",
      designation: "Lead Data Scientist",
      industry: "FinTech & Analytics",
      location: "London, UK",
      status: "VERIFIED",
      bio: "Working on applied forecasting models for global markets. Mentoring students interested in ML engineering and international roles.",
    },
    {
      email: "dev.patel@alumnex.edu",
      fullName: "Dev Patel",
      dept: "ECE",
      gradYear: 2022,
      degree: "B.Tech ECE",
      company: "Aether Semiconductors",
      designation: "Hardware Verification Engineer",
      industry: "Semiconductors",
      location: "San Jose, USA",
      status: "PENDING",
      bio: "ASIC verification engineer passionate about low-power architectures and graduate school advising.",
    },
  ];

  const alumniProfiles: Record<string, { id: string; userId: string }> = {};
  for (const a of alumniDefs) {
    const user = await prisma.user.upsert({
      where: { email: a.email },
      update: {},
      create: {
        institutionId: institution.id,
        departmentId: depts[a.dept].id,
        email: a.email,
        passwordHash: demoPasswordHash,
        fullName: a.fullName,
        role: "ALUMNI",
        isVerified: a.status === "VERIFIED",
      },
    });
    const prof = await prisma.alumniProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        departmentId: depts[a.dept].id,
        graduationYear: a.gradYear,
        degree: a.degree,
        registrationNumber: `AUR${a.gradYear - 4}${a.dept}042`,
        currentCompany: a.company,
        currentDesignation: a.designation,
        industry: a.industry,
        location: a.location,
        bio: a.bio,
        linkedinUrl: "https://linkedin.com/in/example-alumni",
        availableToMentor: true,
        showContact: false,
        verificationStatus: a.status,
      },
    });
    alumniProfiles[a.email] = { id: prof.id, userId: user.id };
  }

  // 8. Placement Drive
  const existingDrive = await prisma.placementDrive.findFirst({
    where: { institutionId: institution.id },
  });
  const drive =
    existingDrive ??
    (await prisma.placementDrive.create({
      data: {
        institutionId: institution.id,
        title: "Annual Campus Placement Season 2026–27",
        academicYear: "2026-27",
        description:
          "Flagship institutional recruitment cycle connecting graduating students with verified product, engineering, and analytics employers.",
        startDate: new Date("2026-08-01"),
        endDate: new Date("2027-04-30"),
        minCgpa: 6.5,
        maxBacklogs: 0,
        status: "ACTIVE",
        departments: {
          create: [
            { departmentId: depts.CSE.id },
            { departmentId: depts.DS.id },
            { departmentId: depts.ECE.id },
          ],
        },
      },
    }));

  // 9. Jobs
  const existingJobs = await prisma.job.count();
  let sweJobId = "";
  let mlJobId = "";

  if (existingJobs === 0) {
    const sweJob = await prisma.job.create({
      data: {
        companyId: northstar.id,
        recruiterId: recruiterProfile.id,
        driveId: drive.id,
        title: "Software Development Engineer I",
        type: "FULL_TIME",
        workMode: "HYBRID",
        location: "Bengaluru, India",
        salaryMin: 18,
        salaryMax: 24,
        salaryUnit: "LPA",
        description:
          "Join our core platform engineering group to build high-throughput APIs, observability pipelines, and modern React operator consoles.",
        responsibilities:
          "Design modular TypeScript and Node.js services; write reliable SQL migrations; collaborate with product architects on latency budgets; participate in code reviews.",
        requiredSkills: "TypeScript, React, Node.js, PostgreSQL",
        openings: 8,
        deadline: new Date("2027-02-28"),
        status: "PUBLISHED",
        allowedDepartments: {
          create: [{ departmentId: depts.CSE.id }, { departmentId: depts.DS.id }],
        },
        eligibilityRule: {
          create: {
            minCgpa: 7.5,
            maxActiveBacklogs: 0,
            minGradYear: 2027,
            maxGradYear: 2027,
            requiredSkills: "TypeScript, Node.js",
            requireVerified: true,
            notes: "Standard product engineering eligibility gate.",
          },
        },
        interviewRounds: {
          create: [
            { name: "Online Technical Assessment", orderIndex: 1, type: "ASSESSMENT", durationMin: 60 },
            { name: "Data Structures & Coding", orderIndex: 2, type: "TECHNICAL", durationMin: 45 },
            { name: "System Design & Architecture", orderIndex: 3, type: "SYSTEM_DESIGN", durationMin: 60 },
            { name: "Hiring Manager & Culture", orderIndex: 4, type: "HR", durationMin: 30 },
          ],
        },
      },
    });
    sweJobId = sweJob.id;

    const mlJob = await prisma.job.create({
      data: {
        companyId: meridian.id,
        driveId: drive.id,
        title: "Applied Data Science Intern",
        type: "INTERNSHIP",
        workMode: "HYBRID",
        location: "Mumbai, India",
        salaryMin: 65000,
        salaryMax: 85000,
        salaryUnit: "PER_MONTH",
        description:
          "Six-month research and production internship working alongside quantitative analysts on time-series anomaly detection.",
        responsibilities:
          "Build feature engineering pipelines in Python; evaluate statistical models; present findings in weekly research reviews.",
        requiredSkills: "Python, Machine Learning, SQL",
        openings: 4,
        deadline: new Date("2027-01-31"),
        status: "PUBLISHED",
        allowedDepartments: {
          create: [{ departmentId: depts.DS.id }, { departmentId: depts.CSE.id }],
        },
        eligibilityRule: {
          create: {
            minCgpa: 8.0,
            maxActiveBacklogs: 0,
            minGradYear: 2027,
            maxGradYear: 2027,
            requiredSkills: "Python, SQL",
            requireVerified: true,
          },
        },
      },
    });
    mlJobId = mlJob.id;

    await prisma.job.create({
      data: {
        companyId: northstar.id,
        alumniId: alumniProfiles["alumni@alumnex.edu"].id,
        title: "Alumni Referral: Frontend Systems Intern",
        type: "REFERRAL",
        workMode: "REMOTE",
        location: "Remote (India)",
        salaryMin: 45000,
        salaryMax: 60000,
        salaryUnit: "PER_MONTH",
        description:
          "Alumni-referred opportunity for students passionate about design systems, performance engineering, and accessible web interfaces.",
        responsibilities:
          "Build reusable React primitives; maintain Storybook documentation; profile rendering performance.",
        requiredSkills: "TypeScript, React, Next.js",
        openings: 2,
        deadline: new Date("2027-02-15"),
        status: "PUBLISHED",
        isReferral: true,
        eligibilityRule: {
          create: {
            minCgpa: 7.0,
            maxActiveBacklogs: 0,
            requiredSkills: "React",
            requireVerified: false,
          },
        },
      },
    });

    await prisma.job.create({
      data: {
        companyId: meridian.id,
        driveId: drive.id,
        title: "Backend Platform Engineer",
        type: "FULL_TIME",
        workMode: "ONSITE",
        location: "Pune, India",
        salaryMin: 14,
        salaryMax: 19,
        salaryUnit: "LPA",
        description:
          "Develop low-latency settlement APIs and audit-grade data services with strong transactional guarantees.",
        responsibilities:
          "Own REST APIs, database schemas, and monitoring dashboards; write integration tests.",
        requiredSkills: "Node.js, PostgreSQL, Docker",
        openings: 5,
        deadline: new Date("2027-03-10"),
        status: "PUBLISHED",
        eligibilityRule: {
          create: {
            minCgpa: 7.0,
            maxActiveBacklogs: 0,
            requiredSkills: "PostgreSQL",
            requireVerified: false,
          },
        },
      },
    });
  } else {
    const firstJob = await prisma.job.findFirst({ where: { title: { contains: "Software Development" } } });
    const secondJob = await prisma.job.findFirst({ where: { title: { contains: "Data Science" } } });
    sweJobId = firstJob?.id ?? "";
    mlJobId = secondJob?.id ?? "";
  }

  // 10. Applications & Interviews
  const existingApps = await prisma.application.count();
  if (existingApps === 0 && sweJobId && mlJobId) {
    const resume = await prisma.resume.findFirst({
      where: { studentId: primaryStudentId },
    });

    const app1 = await prisma.application.create({
      data: {
        studentId: primaryStudentId,
        jobId: sweJobId,
        resumeId: resume?.id,
        status: "INTERVIEW",
        eligibilityStatus: "ELIGIBLE",
        coverNote: "Excited to bring my distributed scheduling and TypeScript internship work to Northstar.",
        internalNotes: "Strong systems portfolio. Fast-tracked to technical round.",
        history: {
          create: [
            { toStatus: "APPLIED", note: "Application submitted by student." },
            { fromStatus: "APPLIED", toStatus: "SHORTLISTED", note: "Shortlisted after resume screening.", changedById: recruiterUser.id },
            { fromStatus: "SHORTLISTED", toStatus: "INTERVIEW", note: "Advanced to technical interview round.", changedById: recruiterUser.id },
          ],
        },
      },
    });

    await prisma.interview.create({
      data: {
        applicationId: app1.id,
        roundName: "Data Structures & Coding",
        interviewerName: "Raghavendra Joshi",
        scheduledAt: new Date("2026-12-28T10:30:00Z"),
        durationMin: 45,
        meetingLink: "https://meet.alumnex.edu/ns-round-2",
        status: "SCHEDULED",
      },
    });

    await prisma.application.create({
      data: {
        studentId: students["diya.nair@alumnex.edu"].id,
        jobId: mlJobId,
        status: "SELECTED",
        eligibilityStatus: "ELIGIBLE",
        coverNote: "Published two forecasting benchmarks during semester 6.",
        history: {
          create: [
            { toStatus: "APPLIED", note: "Application submitted." },
            { fromStatus: "APPLIED", toStatus: "SELECTED", note: "Offer extended by Meridian Quantitative.", changedById: tpoUser.id },
          ],
        },
      },
    });

    await prisma.application.create({
      data: {
        studentId: students["kabir.singh@alumnex.edu"].id,
        jobId: sweJobId,
        status: "UNDER_REVIEW",
        eligibilityStatus: "ELIGIBLE",
        coverNote: "Interested in backend API engineering.",
        history: {
          create: [{ toStatus: "APPLIED", note: "Application submitted." }],
        },
      },
    });
  }

  // 11. Mentorship request
  const existingMentorships = await prisma.mentorshipRequest.count();
  if (existingMentorships === 0) {
    await prisma.mentorshipRequest.create({
      data: {
        studentId: primaryStudentId,
        alumniId: alumniProfiles["alumni@alumnex.edu"].id,
        topic: "Distributed Systems Interview Prep",
        message:
          "Hello Raghavendra, I admire your storage work at Northstar. Could we schedule a 30-minute session to review my system design approach?",
        status: "ACCEPTED",
        responseNote: "Glad to help! Let's connect this Friday evening.",
        sessions: {
          create: {
            scheduledAt: new Date("2026-12-26T14:00:00Z"),
            durationMin: 30,
            meetingLink: "https://meet.alumnex.edu/mentor-101",
            status: "SCHEDULED",
          },
        },
      },
    });
  }

  // 12. Alumni Events
  const existingEvents = await prisma.alumniEvent.count();
  if (existingEvents === 0) {
    await prisma.alumniEvent.createMany({
      data: [
        {
          institutionId: institution.id,
          title: "Annual Founders & Alumni Conclave 2027",
          category: "REUNION",
          description:
            "Flagship campus gathering bringing together alumni leaders, faculty, and graduating scholars for keynote dialogues and mentorship tables.",
          location: "Aurelia Main Auditorium, Bengaluru",
          eventDate: new Date("2027-01-24T09:30:00Z"),
          capacity: 300,
        },
        {
          institutionId: institution.id,
          title: "Global Engineering Careers Panel",
          category: "PANEL",
          description:
            "Interactive webinar featuring verified alumni working in Bengaluru, London, and San Jose on building durable technical careers.",
          location: "Virtual Live Stream",
          eventDate: new Date("2027-01-12T13:00:00Z"),
          capacity: 500,
        },
      ],
    });
  }

  // 13. Notices
  const existingNotices = await prisma.notice.count();
  if (existingNotices === 0) {
    await prisma.notice.createMany({
      data: [
        {
          title: "Northstar Systems Campus Drive — Schedule Released",
          body: "Shortlisted candidates for Software Development Engineer I must confirm interview slots at least 24 hours prior to their scheduled round.",
          audience: "STUDENTS",
          publishedById: tpoUser.id,
        },
        {
          title: "CSE Final Semester Placement Readiness Review",
          body: "All Computer Science students should update their primary resume in Resume Studio and verify active backlog counts before December 30.",
          audience: "DEPARTMENT",
          departmentId: depts.CSE.id,
          publishedById: coordinatorUser.id,
        },
      ],
    });
  }

  // 14. Notifications
  const existingNotifs = await prisma.notification.count();
  if (existingNotifs === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: students["student@alumnex.edu"].userId,
          type: "INTERVIEW",
          title: "Interview Scheduled — Northstar Systems",
          message: "Your Data Structures & Coding round is scheduled for Dec 28, 2026.",
          link: "/dashboard/student",
          isRead: false,
        },
        {
          userId: students["student@alumnex.edu"].userId,
          type: "MENTORSHIP",
          title: "Mentorship Request Accepted",
          message: "Raghavendra Joshi accepted your mentorship request on Distributed Systems Interview Prep.",
          link: "/dashboard/student",
          isRead: false,
        },
        {
          userId: tpoUser.id,
          type: "SYSTEM",
          title: "Pending Recruiter Approval",
          message: "Solis Robotics submitted a recruiter verification request.",
          link: "/dashboard/tpo",
          isRead: false,
        },
        {
          userId: alumniProfiles["alumni@alumnex.edu"].userId,
          type: "MENTORSHIP",
          title: "Upcoming Mentorship Session",
          message: "You have a scheduled 30-min session with Ananya Verma.",
          link: "/dashboard/alumni",
          isRead: false,
        },
      ],
    });
  }

  // 15. Initial Audit Log
  const existingAudit = await prisma.auditLog.count();
  if (existingAudit === 0) {
    await prisma.auditLog.create({
      data: {
        actorId: superAdmin.id,
        action: "PLATFORM_INITIALIZED",
        entityType: "Institution",
        entityId: institution.id,
        metadata: JSON.stringify({ note: "Synthetic demonstration dataset seeded." }),
      },
    });
  }

  console.log("ALUMNEX seed completed successfully.");
  console.log("Demo accounts (password: Alumnex@2026):");
  console.log("  STUDENT:     student@alumnex.edu");
  console.log("  RECRUITER:   recruiter@alumnex.edu");
  console.log("  TPO:         tpo@alumnex.edu");
  console.log("  ALUMNI:      alumni@alumnex.edu");
  console.log("  COORDINATOR: coordinator@alumnex.edu");
  console.log("  SUPER_ADMIN: admin@alumnex.edu");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
