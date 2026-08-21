# Binary Search on Sorted Data

A code-first note on search **algorithms** and their **complexity**. This one
auto-detects as **CS / Algorithms** — fenced code blocks in several languages and
Big-O analysis everywhere.

## The algorithm

```python
def binary_search(arr, target):
    lo, hi = 0, len(arr) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
```

```cpp
int binarySearch(const vector<int>& arr, int target) {
  int lo = 0, hi = (int)arr.size() - 1;
  while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;
    if (arr[mid] == target) return mid;
    arr[mid] < target ? lo = mid + 1 : hi = mid - 1;
  }
  return -1;
}
```

## Complexity

> **Time complexity:** $O(\log n)$ — each step halves the search space.
> **Space complexity:** $O(1)$ iterative; $O(\log n)$ for the recursive version
> (call stack).

## Loop invariant

> **Invariant:** if `target` exists in `arr`, it lies in `[lo, hi]` at every
> iteration. Termination is guaranteed because `hi - lo` strictly decreases.
> This is the classic **divide and conquer** pattern: break the problem in half,
> recurse on one side.

## Pitfalls & variants

- Overflow-safe midpoint: `lo + (hi - lo) / 2` — avoids integer overflow.
- **Boundary search**: first/last occurrence needs tweaked conditions.
- Binary search also works on **rotated arrays** and on answers to
  **predicate-based** problems (e.g. "smallest value making `f(x)` true").

| Variant        | Condition                     | Returns            |
|----------------|-------------------------------|--------------------|
| Exact match    | `arr[mid] == target`          | First index        |
| Lower bound    | `arr[mid] >= target`          | First ≥ target     |
| Upper bound    | `arr[mid] > target`           | First > target     |

> [!warning]
> Off-by-one errors are the #1 source of **bugs** in binary search. Test with
> an empty array, a single element, and the target at both ends.

## Recursive version (Java)

```java
int search(int[] a, int t, int lo, int hi) {
    if (lo > hi) return -1;
    int mid = lo + (hi - lo) / 2;
    if (a[mid] == t) return mid;
    return a[mid] < t ? search(a, t, mid + 1, hi)
                      : search(a, t, lo, mid - 1);
}
```

**Recursion depth** is bounded by $\log_2 n$, so no stack overflow risk until
$n$ exceeds ~$2^{30}$.
