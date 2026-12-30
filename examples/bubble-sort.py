# Example AlgoFlow v2 Python Trace Script
# Run: pnpm cli trace examples/bubble-sort.py -o bubble.trace.json

algoflow.set_meta({
    "id": "custom-py-bubble",
    "title": "Bubble Sort (Custom Python Trace)",
    "category": "sorting",
    "complexity": {"time": "O(n²)", "space": "O(1)"},
})

a = algoflow.array("main", [42, 18, 27, 11, 34], title="Array · Bar Elevation", mode="bars")

algoflow.snapshot("Initial array ready for Bubble Sort.", badge="INIT", tone="active", line=11)

n = len(a)
for i in range(n - 1):
    for j in range(n - 1 - i):
        a.set_pointer("j", j, "j", tone="compare", position="top")
        if a.compare(j, j + 1, line=19, variables={"i": i, "j": j}) > 0:
            a.swap(j, j + 1, line=20, variables={"i": i, "j": j})
    a.mark_done(n - 1 - i)

a.mark_done(0)
a.clear_transient()
a.remove_pointer("j")
algoflow.snapshot(f"Sorted: {a.values()}", badge="DONE", tone="done", line=25)
