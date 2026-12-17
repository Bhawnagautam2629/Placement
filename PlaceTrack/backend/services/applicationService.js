const VALID_TRANSITIONS = {
  Applied: ['Shortlisted', 'Assessment', 'Interview', 'Rejected'],
  Shortlisted: ['Assessment', 'Interview', 'Selected', 'Rejected'],
  Assessment: ['Interview', 'Selected', 'Rejected'],
  Interview: ['Selected', 'Rejected'],
  Selected: [],
  Rejected: [],
};

function canTransitionStatus(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return true;
  const allowed = VALID_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
}

function getAllowedNextStatuses(currentStatus) {
  return VALID_TRANSITIONS[currentStatus] || [];
}

module.exports = { VALID_TRANSITIONS, canTransitionStatus, getAllowedNextStatuses };
