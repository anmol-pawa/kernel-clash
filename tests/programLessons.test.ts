import { describe, expect, it } from "vitest";
import { IMAGE_CHECK_OBJECTS, PROGRAM_LESSONS, REDIRECT_CHECK, ZOMBIE_CHECK } from "@/content/programLessons";
import { LESSON_INDEX } from "@/content/saveIndex";
import { lessonById, lessonsOf } from "@/content/lessons";
import { grade, type McqQ, type MultiQ, type OrderQ } from "@/game/engine/question";
import { redirected, zombiesAfterOneWait } from "@/game/sim/program";
import { ADDRSPACE_ROWS, FD_EXAMPLE } from "@/components/lesson/Diagrams";

describe("redirections", () => {
  it("apply left to right, so the order of > and 2>&1 matters", () => {
    expect(redirected([{ fd: 1, file: "f" }, { fd: 2, dupOf: 1 }])).toEqual({ 0: "terminal", 1: "f", 2: "f" });
    expect(redirected([{ fd: 2, dupOf: 1 }, { fd: 1, file: "f" }])).toEqual({ 0: "terminal", 1: "f", 2: "terminal" });
    expect(() => redirected([{ fd: 2, dupOf: 7 }])).toThrow();
  });
});

describe("process-image lessons", () => {
  it("are four Kernel Summit lessons, one diagram each, listed in the save index", () => {
    const ids = PROGRAM_LESSONS.map((l) => l.id);
    expect(ids).toEqual(["image-layout", "image-linking", "image-fds", "image-signals"]);
    expect(lessonsOf("interview").slice(-4).map((l) => l.id)).toEqual(ids);
    expect(LESSON_INDEX.interview.slice(-4)).toEqual(ids);
    expect(PROGRAM_LESSONS.map((l) => l.pages.flatMap((p) => (p.diagram ? [p.diagram] : [])))).toEqual([["addrspace"], ["linking"], ["fdtables"], ["sigdeliver"]]);
  });

  it("layout check: data, text and rodata are in the file; bss and heap are not", () => {
    const q = lessonById("image-layout")!.check as MultiQ;
    expect(q.answers).toEqual([0, 2, 4]);
    expect(q.options).toHaveLength(IMAGE_CHECK_OBJECTS.length);
    expect(grade(q, { kind: "multi", choices: [0, 2, 4] })).toBe(true);
    expect(grade(q, { kind: "multi", choices: [0, 1, 2, 4] })).toBe(false);
  });

  it("linking check: kernel, then ld.so maps and relocates, then main", () => {
    const q = lessonById("image-linking")!.check as OrderQ;
    expect(q.steps[0]).toContain("execve");
    expect(q.steps[2]).toContain("maps the shared libraries");
    expect(q.steps[4]).toContain("main");
    expect(grade(q, { kind: "order", order: [0, 1, 2, 3, 4] })).toBe(true);
    expect(grade(q, { kind: "order", order: [0, 2, 1, 3, 4] })).toBe(false);
  });

  it("redirect check: 2>&1 before > leaves stderr on the terminal", () => {
    expect(REDIRECT_CHECK).toMatchObject({ 1: "out.log", 2: "terminal" });
    const q = lessonById("image-fds")!.check as McqQ;
    expect(q.options[q.answer]).toBe("stdout to out.log, stderr to the terminal");
    for (let i = 0; i < q.options.length; i++) expect(grade(q, { kind: "mcq", choice: i })).toBe(i === q.answer);
  });

  it("zombie check: four exits merge into one delivery, leaving three", () => {
    expect(zombiesAfterOneWait(4)).toBe(3);
    expect(zombiesAfterOneWait(0)).toBe(0);
    expect(ZOMBIE_CHECK).toBe(3);
    const q = lessonById("image-signals")!.check;
    expect(grade(q, { kind: "numeric", value: "3" })).toBe(true);
    expect(grade(q, { kind: "numeric", value: "0" })).toBe(false);
  });

  it("diagrams agree with the simulator", () => {
    expect(FD_EXAMPLE).toEqual({ "3": 10, "4": 10, "5": 0 });
    expect(ADDRSPACE_ROWS.filter((r) => r.inFile).map((r) => r.label)).toEqual(["DATA", "RODATA", "TEXT"]);
  });
});
