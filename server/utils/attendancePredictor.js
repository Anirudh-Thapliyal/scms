/**
 * Calculates whether a student is in the Safe Zone (>= 75%) or Shortage Zone (< 75%).
 * Credits late marks as 0.5 present, matching attendanceController aggregation.
 */
function calculatePrediction(attended, total, targetRatio = 0.75) {
  if (!total || total <= 0) {
    return {
      status: 'safe',
      targetPercentage: Math.round(targetRatio * 100),
      canMiss: 0,
      needToAttend: 0,
      message: 'No classes recorded yet'
    };
  }

  const ratio = attended / total;
  const targetPct = Math.round(targetRatio * 100);

  if (ratio >= targetRatio) {
    // Solve: attended / (total + x) >= targetRatio  =>  x <= (attended - targetRatio * total) / targetRatio
    const canMiss = Math.max(0, Math.floor((attended - targetRatio * total) / targetRatio + 1e-9));
    return {
      status: 'safe',
      targetPercentage: targetPct,
      canMiss,
      needToAttend: 0,
      message:
        canMiss > 0
          ? `Safe — you can miss ${canMiss} more ${canMiss === 1 ? 'class' : 'classes'}`
          : `On the edge — don't miss the next class`
    };
  }

  // Solve: (attended + y) / (total + y) >= targetRatio  =>  y >= (targetRatio * total - attended) / (1 - targetRatio)
  const needToAttend = Math.max(1, Math.ceil((targetRatio * total - attended) / (1 - targetRatio) - 1e-9));
  return {
    status: 'shortage',
    targetPercentage: targetPct,
    canMiss: 0,
    needToAttend,
    message: `Attend next ${needToAttend} ${needToAttend === 1 ? 'class' : 'classes'} in a row to reach ${targetPct}%`
  };
}

module.exports = { calculatePrediction };
