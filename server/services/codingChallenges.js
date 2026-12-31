const challenges = [
  {
    id: 'two-sum', title: 'Two Sum', topic: 'Arrays · Hash maps', levels: ['Beginner', 'Intermediate', 'Advanced'], functionName: 'twoSum',
    prompt: 'Given an integer array nums and an integer target, return the indices of two distinct values whose sum equals target. Return an empty array if no pair exists. Assume at most one answer.',
    constraints: ['2 ≤ nums.length ≤ 100,000', '-1,000,000,000 ≤ nums[i], target ≤ 1,000,000,000', 'Aim for O(n) time.'],
    starterCode: 'function twoSum(nums, target) {\n  // Return the two indices.\n\n}',
    examples: [{ input: [[2, 7, 11, 15], 9], output: [0, 1] }, { input: [[3, 2, 4], 6], output: [1, 2] }],
    hints: ['For each value, ask whether its complement has already appeared.', 'A hash map can store each earlier value and its index in one pass.'], expectedComplexity: 'O(n) time and O(n) space',
  },
  {
    id: 'valid-parentheses', title: 'Valid Parentheses', topic: 'Stacks · Strings', levels: ['Beginner', 'Intermediate', 'Advanced'], functionName: 'isValid',
    prompt: 'Given a string containing only (), {}, and [], decide whether every opening bracket is closed by the same type in the correct order.',
    constraints: ['0 ≤ s.length ≤ 10,000', 'Every character is one of (){}[].', 'A closing bracket must match the most recent unmatched opener.'],
    starterCode: 'function isValid(s) {\n  // Return true or false.\n\n}',
    examples: [{ input: ['()[]{}'], output: true }, { input: ['([)]'], output: false }, { input: ['{[]}'], output: true }],
    hints: ['The most recently opened bracket must be the first one closed.', 'Keep open brackets in a stack and compare each closer with the stack top.'], expectedComplexity: 'O(n) time and O(n) space',
  },
  {
    id: 'climbing-stairs', title: 'Climbing Stairs', topic: 'Dynamic programming · Patterns', levels: ['Beginner', 'Intermediate', 'Advanced'], functionName: 'climbStairs',
    prompt: 'You are climbing a staircase with n steps. Each move can climb either 1 or 2 steps. Return the number of distinct ways to reach the top.',
    constraints: ['1 ≤ n ≤ 45', 'The answer fits a signed 32-bit integer.', 'Describe how the previous two states lead to the next one.'],
    starterCode: 'function climbStairs(n) {\n  // Return the number of distinct ways.\n\n}',
    examples: [{ input: [2], output: 2 }, { input: [3], output: 3 }, { input: [1], output: 1 }],
    hints: ['To reach step n, the last move came from step n - 1 or n - 2.', 'Keep the previous two counts and update them once per step.'], expectedComplexity: 'O(n) time and O(1) space',
  },
  {
    id: 'longest-substring', title: 'Longest Substring Without Repeating Characters', topic: 'Strings · Sliding window', levels: ['Intermediate', 'Advanced'], functionName: 'lengthOfLongestSubstring',
    prompt: 'Given a string s, return the length of the longest contiguous substring that contains no repeated characters.',
    constraints: ['0 ≤ s.length ≤ 100,000', 'The string may contain spaces and punctuation.', 'Target O(n) time.'],
    starterCode: 'function lengthOfLongestSubstring(s) {\n  // Return the maximum length.\n\n}',
    examples: [{ input: ['abcabcbb'], output: 3 }, { input: ['bbbbb'], output: 1 }, { input: ['pwwkew'], output: 3 }],
    hints: ['Track a moving window whose characters are unique.', 'When a duplicate appears, move the left edge past its previous position.'], expectedComplexity: 'O(n) time and O(k) space',
  },
  {
    id: 'product-except-self', title: 'Product of Array Except Self', topic: 'Arrays · Prefix/suffix', levels: ['Intermediate', 'Advanced'], functionName: 'productExceptSelf',
    prompt: 'Return an array where each position contains the product of every input value except the value at that position. Do not use division.',
    constraints: ['2 ≤ nums.length ≤ 100,000', 'The product of any prefix or suffix fits a signed 32-bit integer.', 'Aim for O(n) time.'],
    starterCode: 'function productExceptSelf(nums) {\n  // Return the output array without using division.\n\n}',
    examples: [{ input: [[1, 2, 3, 4]], output: [24, 12, 8, 6] }, { input: [[-1, 1, 0, -3, 3]], output: [0, 0, 9, 0, 0] }],
    hints: ['At each index, combine the product to its left with the product to its right.', 'A first pass can store prefix products; a reverse pass can multiply suffix products in place.'], expectedComplexity: 'O(n) time and O(1) extra space excluding output',
  },
  {
    id: 'merge-intervals', title: 'Merge Intervals', topic: 'Sorting · Intervals', levels: ['Intermediate', 'Advanced'], functionName: 'mergeIntervals',
    prompt: 'Given an array of [start, end] intervals, merge every overlapping pair and return the remaining non-overlapping intervals.',
    constraints: ['1 ≤ intervals.length ≤ 10,000', 'start ≤ end for each interval.', 'Touching intervals such as [1,4] and [4,5] overlap.'],
    starterCode: 'function mergeIntervals(intervals) {\n  // Return merged intervals.\n\n}',
    examples: [{ input: [[[1, 3], [2, 6], [8, 10], [15, 18]]], output: [[1, 6], [8, 10], [15, 18]] }, { input: [[[1, 4], [4, 5]]], output: [[1, 5]] }],
    hints: ['Sort intervals by their starting value first.', 'Walk once through the sorted list and extend the last output interval when ranges overlap.'], expectedComplexity: 'O(n log n) time due to sorting',
  },
  {
    id: 'max-subarray', title: 'Maximum Subarray', topic: 'Arrays · Dynamic programming', levels: ['Intermediate', 'Advanced'], functionName: 'maxSubArray',
    prompt: 'Given an integer array, return the largest possible sum of a non-empty contiguous subarray.',
    constraints: ['1 ≤ nums.length ≤ 100,000', '-10,000 ≤ nums[i] ≤ 10,000', 'The answer must use at least one element.'],
    starterCode: 'function maxSubArray(nums) {\n  // Return the largest contiguous sum.\n\n}',
    examples: [{ input: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], output: 6 }, { input: [[-3, -2, -5]], output: -2 }],
    hints: ['At each position, decide whether to extend the previous subarray or start a new one.', 'Keep both the best sum ending here and the best sum seen overall.'], expectedComplexity: 'O(n) time and O(1) space',
  },
];

export function getCodingChallenge(difficulty = 'Intermediate', focusArea = '', questionNumber = 1) {
  const levelPool = challenges.filter((challenge) => challenge.levels.includes(difficulty));
  const terms = String(focusArea || '').toLowerCase().split(/[^a-z0-9]+/).filter((term) => term.length > 2);
  const focused = terms.length
    ? levelPool.filter((challenge) => terms.some((term) => `${challenge.title} ${challenge.topic} ${challenge.prompt}`.toLowerCase().includes(term)))
    : [];
  const pool = focused.length ? focused : levelPool;
  const challenge = pool[(Math.max(1, Number(questionNumber) || 1) - 1) % pool.length] || challenges[0];
  return {
    id: challenge.id,
    title: challenge.title,
    topic: challenge.topic,
    prompt: challenge.prompt,
    constraints: challenge.constraints,
    starterCode: challenge.starterCode,
    functionName: challenge.functionName,
    examples: challenge.examples,
    hints: challenge.hints,
    expectedComplexity: challenge.expectedComplexity,
  };
}
