export const SUPPORTED_LANGUAGES = [
  { id: 'python', label: 'Python 3', monacoLang: 'python' },
  { id: 'javascript', label: 'JavaScript (Node.js)', monacoLang: 'javascript' },
  { id: 'java', label: 'Java (JDK 21)', monacoLang: 'java' },
  { id: 'cpp', label: 'C++ (GCC)', monacoLang: 'cpp' },
  { id: 'c', label: 'C (GCC)', monacoLang: 'c' }
];

export const ROUND2_PROBLEMS_BACKEND = [
  {
    id: 1,
    title: "Two Sum",
    difficulty: "Easy",
    points: 20,
    functionName: "two_sum",
    methodName: "twoSum",
    params: [
      { name: "nums", type: "int[]" },
      { name: "target", type: "int" }
    ],
    returnType: "int[]",
    shortDesc: "Find the indices of two elements whose sum equals the target.",
    description: `Given an array of integers \`nums\` and an integer \`target\`, return the indices of two numbers whose sum is equal to the target.

You may assume that exactly one valid solution exists, and you cannot use the same element twice.

Return the indices in ascending order.`,
    inputFormat: "A list of integers `nums` and an integer `target`.",
    outputFormat: "Return an array/list containing the two indices in ascending order.",
    constraints: [
      "2 <= len(nums) <= 10^4",
      "-10^9 <= nums[i] <= 10^9",
      "-10^9 <= target <= 10^9",
      "Exactly one valid solution exists."
    ],
    starterCode: `def two_sum(nums, target):
    # Write your Python solution here
    pass
`,
    starterCodeByLanguage: {
      python: `def two_sum(nums, target):
    # Write your Python solution here
    pass
`,
      javascript: `function twoSum(nums, target) {
  // Write your JavaScript solution here
  return [];
}
`,
      java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        // Write your Java solution here
        return new int[]{};
    }
}
`,
      cpp: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        // Write your C++ solution here
        return {};
    }
};
`,
      c: `int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    // Allocate result array of size 2 and set *returnSize = 2
    *returnSize = 0;
    return NULL;
}
`
    },
    sampleInput: "[[2, 7, 11, 15], 9]",
    sampleOutput: "[0, 1]",
    publicTestCases: [
      { id: 1, input: "[[2, 7, 11, 15], 9]", expected: "[0, 1]" },
      { id: 2, input: "[[3, 2, 4], 6]", expected: "[1, 2]" },
      { id: 3, input: "[[3, 3], 6]", expected: "[0, 1]" }
    ],
    hiddenTestCases: [
      { id: 4, input: "[[-3, 4, 3, 90], 0]", expected: "[0, 2]" },
      { id: 5, input: "[[1, 5, 7, 10, 13], 18]", expected: "[1, 4]" }
    ]
  },
  {
    id: 2,
    title: "Valid Anagram",
    difficulty: "Easy",
    points: 20,
    functionName: "is_anagram",
    methodName: "isAnagram",
    params: [
      { name: "s", type: "string" },
      { name: "t", type: "string" }
    ],
    returnType: "boolean",
    shortDesc: "Check whether two strings are anagrams of each other.",
    description: `Given two strings \`s\` and \`t\`, return \`True\` / \`true\` if \`t\` is an anagram of \`s\`, and \`False\` / \`false\` otherwise.

An anagram is a word formed by rearranging the letters of another word using all the original characters exactly once.`,
    inputFormat: "Two strings `s` and `t`.",
    outputFormat: "Return a boolean (True/False).",
    constraints: [
      "1 <= len(s), len(t) <= 5 * 10^4",
      "Both strings contain only lowercase English letters."
    ],
    starterCode: `def is_anagram(s, t):
    # Write your Python solution here
    pass
`,
    starterCodeByLanguage: {
      python: `def is_anagram(s, t):
    # Write your Python solution here
    pass
`,
      javascript: `function isAnagram(s, t) {
  // Write your JavaScript solution here
  return false;
}
`,
      java: `class Solution {
    public boolean isAnagram(String s, String t) {
        // Write your Java solution here
        return false;
    }
}
`,
      cpp: `class Solution {
public:
    bool isAnagram(string s, string t) {
        // Write your C++ solution here
        return false;
    }
};
`,
      c: `bool isAnagram(char* s, char* t) {
    // Write your C solution here
    return false;
}
`
    },
    sampleInput: "[\"anagram\", \"nagaram\"]",
    sampleOutput: "True",
    publicTestCases: [
      { id: 1, input: "[\"anagram\", \"nagaram\"]", expected: "True" },
      { id: 2, input: "[\"rat\", \"car\"]", expected: "False" },
      { id: 3, input: "[\"listen\", \"silent\"]", expected: "True" }
    ],
    hiddenTestCases: [
      { id: 4, input: "[\"aabb\", \"abbb\"]", expected: "False" },
      { id: 5, input: "[\"a\", \"a\"]", expected: "True" }
    ]
  },
  {
    id: 3,
    title: "Move Zeroes",
    difficulty: "Easy",
    points: 20,
    functionName: "move_zeroes",
    methodName: "moveZeroes",
    params: [
      { name: "nums", type: "int[]" }
    ],
    returnType: "int[]",
    shortDesc: "Move all zeroes to the end of an array while maintaining the order of non-zero elements.",
    description: `Given an array of integers \`nums\`, move all zeroes to the end of the array without changing the relative order of the non-zero elements.

Modify the original array in place and return the modified array.`,
    inputFormat: "A list of integers `nums`.",
    outputFormat: "Return the modified array with all zeroes moved to the end.",
    constraints: [
      "1 <= len(nums) <= 10^4",
      "-2^31 <= nums[i] <= 2^31 - 1",
      "The relative order of non-zero elements must be maintained."
    ],
    starterCode: `def move_zeroes(nums):
    # Write your Python solution here
    pass
`,
    starterCodeByLanguage: {
      python: `def move_zeroes(nums):
    # Write your Python solution here
    pass
`,
      javascript: `function moveZeroes(nums) {
  // Write your JavaScript solution here
  return nums;
}
`,
      java: `class Solution {
    public int[] moveZeroes(int[] nums) {
        // Write your Java solution here
        return nums;
    }
}
`,
      cpp: `class Solution {
public:
    vector<int> moveZeroes(vector<int>& nums) {
        // Write your C++ solution here
        return nums;
    }
};
`,
      c: `int* moveZeroes(int* nums, int numsSize, int* returnSize) {
    // Modify nums in-place, set *returnSize = numsSize, and return nums
    *returnSize = numsSize;
    return nums;
}
`
    },
    sampleInput: "[0, 1, 0, 3, 12]",
    sampleOutput: "[1, 3, 12, 0, 0]",
    publicTestCases: [
      { id: 1, input: "[0, 1, 0, 3, 12]", expected: "[1, 3, 12, 0, 0]" },
      { id: 2, input: "[0]", expected: "[0]" },
      { id: 3, input: "[1, 2, 3]", expected: "[1, 2, 3]" }
    ],
    hiddenTestCases: [
      { id: 4, input: "[0, 0, 0, 0]", expected: "[0, 0, 0, 0]" },
      { id: 5, input: "[0, -1, 0, -3, 5, 0]", expected: "[-1, -3, 5, 0, 0, 0]" }
    ]
  },
  {
    id: 4,
    title: "Longest Mountain in Array",
    difficulty: "Medium",
    points: 20,
    functionName: "longest_mountain",
    methodName: "longestMountain",
    params: [
      { name: "arr", type: "int[]" }
    ],
    returnType: "int",
    shortDesc: "Find the length of the longest mountain in an array.",
    description: `Given an array of integers \`arr\`, return the length of the longest mountain in the array.

A mountain is a contiguous subarray that satisfies the following conditions:

1. It contains at least three elements.
2. The elements strictly increase until a peak is reached.
3. After the peak, the elements strictly decrease.

If no valid mountain exists, return \`0\`.

For example, in the array [2, 1, 4, 7, 3, 2, 5], the longest mountain is [1, 4, 7, 3, 2], which has a length of 5.`,
    inputFormat: "A list of integers `arr`.",
    outputFormat: "Return an integer representing the length of the longest mountain, or 0 if no mountain exists.",
    constraints: [
      "1 <= len(arr) <= 10^4",
      "0 <= arr[i] <= 10^4",
      "A valid mountain must contain at least three elements."
    ],
    starterCode: `def longest_mountain(arr):
    # Write your Python solution here
    pass
`,
    starterCodeByLanguage: {
      python: `def longest_mountain(arr):
    # Write your Python solution here
    pass
`,
      javascript: `function longestMountain(arr) {
  // Write your JavaScript solution here
  return 0;
}
`,
      java: `class Solution {
    public int longestMountain(int[] arr) {
        // Write your Java solution here
        return 0;
    }
}
`,
      cpp: `class Solution {
public:
    int longestMountain(vector<int>& arr) {
        // Write your C++ solution here
        return 0;
    }
};
`,
      c: `int longestMountain(int* arr, int arrSize) {
    // Write your C solution here
    return 0;
}
`
    },
    sampleInput: "[2, 1, 4, 7, 3, 2, 5]",
    sampleOutput: "5",
    publicTestCases: [
      { id: 1, input: "[2, 1, 4, 7, 3, 2, 5]", expected: "5" },
      { id: 2, input: "[2, 2, 2]", expected: "0" },
      { id: 3, input: "[0, 1, 2, 3, 2, 1, 0]", expected: "7" }
    ],
    hiddenTestCases: [
      { id: 4, input: "[1, 2, 3, 4, 5]", expected: "0" },
      { id: 5, input: "[1, 3, 2, 4, 6, 8, 5, 3, 1]", expected: "7" }
    ]
  },
  {
    id: 5,
    title: "3Sum",
    difficulty: "Medium",
    points: 20,
    functionName: "three_sum",
    methodName: "threeSum",
    params: [
      { name: "nums", type: "int[]" }
    ],
    returnType: "int[][]",
    shortDesc: "Find all unique triplets in an array whose sum is equal to zero.",
    description: `Given an array of integers \`nums\`, return all unique triplets [nums[i], nums[j], nums[k]] such that:

1. i, j and k are distinct indices.
2. nums[i] + nums[j] + nums[k] = 0.
3. The result must not contain duplicate triplets.

Each triplet must be sorted in ascending order, and the final list of triplets must be sorted in lexicographical order.

If no valid triplets exist, return an empty list.`,
    inputFormat: "A list of integers `nums`.",
    outputFormat: "Return a sorted list of unique triplets whose sum is equal to zero.",
    constraints: [
      "3 <= len(nums) <= 3000",
      "-10^5 <= nums[i] <= 10^5",
      "The result must not contain duplicate triplets."
    ],
    starterCode: `def three_sum(nums):
    # Write your Python solution here
    pass
`,
    starterCodeByLanguage: {
      python: `def three_sum(nums):
    # Write your Python solution here
    pass
`,
      javascript: `function threeSum(nums) {
  // Write your JavaScript solution here
  return [];
}
`,
      java: `import java.util.*;

class Solution {
    public List<List<Integer>> threeSum(int[] nums) {
        // Write your Java solution here
        return new ArrayList<>();
    }
}
`,
      cpp: `class Solution {
public:
    vector<vector<int>> threeSum(vector<int>& nums) {
        // Write your C++ solution here
        return {};
    }
};
`,
      c: `int** threeSum(int* nums, int numsSize, int* returnSize, int** returnColumnSizes) {
    // Allocate result triplets and set *returnSize and *returnColumnSizes
    *returnSize = 0;
    *returnColumnSizes = NULL;
    return NULL;
}
`
    },
    sampleInput: "[-1, 0, 1, 2, -1, -4]",
    sampleOutput: "[[-1, -1, 2], [-1, 0, 1]]",
    publicTestCases: [
      { id: 1, input: "[-1, 0, 1, 2, -1, -4]", expected: "[[-1, -1, 2], [-1, 0, 1]]" },
      { id: 2, input: "[0, 1, 1]", expected: "[]" },
      { id: 3, input: "[0, 0, 0]", expected: "[[0, 0, 0]]" }
    ],
    hiddenTestCases: [
      { id: 4, input: "[-2, 0, 1, 1, 2]", expected: "[[-2, 0, 2], [-2, 1, 1]]" },
      { id: 5, input: "[-4, -2, -2, 0, 2, 2, 4]", expected: "[[-4, 0, 4], [-4, 2, 2], [-2, -2, 4], [-2, 0, 2]]" }
    ]
  }
];

// Helper to strip hidden test cases for student API delivery
export const getStudentRound2Problems = () => {
  return ROUND2_PROBLEMS_BACKEND.map(({
    id,
    title,
    difficulty,
    points,
    functionName,
    methodName,
    shortDesc,
    description,
    inputFormat,
    outputFormat,
    constraints,
    starterCode,
    starterCodeByLanguage,
    sampleInput,
    sampleOutput,
    publicTestCases
  }) => ({
    id,
    title,
    difficulty,
    points,
    functionName,
    methodName,
    shortDesc,
    description,
    inputFormat,
    outputFormat,
    constraints,
    starterCode,
    starterCodeByLanguage,
    sampleInput,
    sampleOutput,
    publicTestCases
  }));
};
