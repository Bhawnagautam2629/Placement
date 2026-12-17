function normalizeCourse(course) {
  return String(course || '').trim().toLowerCase();
}

function isCourseEligible(studentCourse, eligibleCourses = []) {
  const sCourse = normalizeCourse(studentCourse);
  if (!sCourse) return false;
  return eligibleCourses.some((allowed) => {
    const a = normalizeCourse(allowed);
    if (a === sCourse) return true;
    // Allow generic "B.Tech" criterion to match specialized B.Tech branches (e.g., "B.Tech CSE")
    if (a === 'b.tech' && sCourse.startsWith('b.tech')) return true;
    return false;
  });
}

function checkStudentEligibility(student, drive, now = new Date()) {
  const reasons = [];

  if (!student) {
    return {
      eligible: false,
      reasons: ['Student profile not found. Please complete your academic profile.'],
      primaryReason: 'Student profile not found. Please complete your academic profile.',
    };
  }

  // 1. Required academic profile completeness check
  const missingFields = [];
  if (!student.course || !student.course.trim()) missingFields.push('Course');
  if (!student.department || !student.department.trim()) missingFields.push('Department');
  if (student.cgpa === null || student.cgpa === undefined || Number.isNaN(Number(student.cgpa))) {
    missingFields.push('CGPA');
  }
  if (!student.graduationYear) missingFields.push('Graduation Year');
  if (student.activeBacklogs === null || student.activeBacklogs === undefined) {
    missingFields.push('Active Backlogs');
  }
  if (missingFields.length > 0) {
    reasons.push(`Complete academic profile fields: ${missingFields.join(', ')}`);
  }

  // 2. Drive status check
  if (drive.status !== 'Active') {
    reasons.push(`Placement drive is currently ${drive.status} and not accepting applications`);
  }

  // 3. Application deadline check
  if (drive.applicationDeadline) {
    const deadline = new Date(drive.applicationDeadline);
    if (now > deadline) {
      reasons.push('Application deadline has passed');
    }
  }

  // 4. Course check
  if (student.course && !isCourseEligible(student.course, drive.eligibleCourses || [])) {
    reasons.push(
      `Course ${student.course} is not in eligible courses (${(drive.eligibleCourses || []).join(', ')})`
    );
  }

  // 5. CGPA check
  if (
    student.cgpa !== null &&
    student.cgpa !== undefined &&
    Number(student.cgpa) < Number(drive.minimumCGPA)
  ) {
    reasons.push(
      `Requires minimum ${Number(drive.minimumCGPA).toFixed(2)} CGPA (Your CGPA: ${Number(
        student.cgpa
      ).toFixed(2)})`
    );
  }

  // 6. Active backlogs check
  if (
    student.activeBacklogs !== null &&
    student.activeBacklogs !== undefined &&
    Number(student.activeBacklogs) > Number(drive.maximumBacklogs)
  ) {
    reasons.push(
      `Maximum ${drive.maximumBacklogs} active backlog(s) allowed (You have ${student.activeBacklogs})`
    );
  }

  // 7. Graduation year check
  if (
    student.graduationYear &&
    Number(student.graduationYear) !== Number(drive.graduationYear)
  ) {
    reasons.push(
      `Open only for ${drive.graduationYear} graduating batch (Your batch: ${student.graduationYear})`
    );
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    primaryReason: reasons[0] || null,
  };
}

module.exports = { checkStudentEligibility, isCourseEligible };
