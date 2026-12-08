// Fee rule: full consultationFee, or 80% (rounded to nearest rupee) for video visits
function calculateFee(consultationFee, visitType) {
  if (visitType === 'video') return Math.round(consultationFee * 0.8);
  return consultationFee;
}

module.exports = calculateFee;
