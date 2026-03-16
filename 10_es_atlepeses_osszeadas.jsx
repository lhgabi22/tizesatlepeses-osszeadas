import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { CheckCircle2, Home, RotateCcw, Volume2, VolumeX } from "lucide-react";

const TOPICS = [
  { value: "9", label: "9-hez adás" },
  { value: "8", label: "8-hoz adás" },
  { value: "7", label: "7-hez adás" },
  { value: "6", label: "6-hoz adás" },
  { value: "mixed", label: "Vegyes" },
];

const MODELS = [
  { value: "demo", label: "Bemutatás" },
  { value: "practice", label: "Kérdezős gyakorlás" },
];

const TASK_TYPES = [
  { value: "teacher", label: "Tanári példa" },
  { value: "random", label: "Véletlen feladat" },
];

const ANSWER_MODES = [
  { value: "spoken", label: "Csak szóbeli" },
  { value: "click", label: "Csak kattintós" },
  { value: "mixed", label: "Vegyes" },
];

const POSITIONS = [
  { x: 40, y: 40 },
  { x: 100, y: 40 },
  { x: 160, y: 40 },
  { x: 220, y: 40 },
  { x: 280, y: 40 },
  { x: 40, y: 105 },
  { x: 100, y: 105 },
  { x: 160, y: 105 },
  { x: 220, y: 105 },
  { x: 280, y: 105 },
  { x: 40, y: 215 },
  { x: 100, y: 215 },
  { x: 160, y: 215 },
  { x: 220, y: 215 },
  { x: 280, y: 215 },
  { x: 40, y: 280 },
  { x: 100, y: 280 },
  { x: 160, y: 280 },
  { x: 220, y: 280 },
  { x: 280, y: 280 },
];

function range(a, b) {
  const out = [];
  for (let i = a; i <= b; i += 1) out.push(i);
  return out;
}

function getSecondNumberPool(first) {
  return range(1, 10);
}

function getRandomTask(topic) {
  const first = topic === "mixed" ? [9, 8, 7, 6][Math.floor(Math.random() * 4)] : Number(topic);
  const pool = getSecondNumberPool(first);
  const second = pool[Math.floor(Math.random() * pool.length)];
  return { first, second };
}

function buildWrongPairs(second, needed, remainder) {
  const correct = `${needed} + ${remainder}`;
  const wrongs = [];

  const candidates = [
    `${Math.max(0, needed - 1)} + ${second - Math.max(0, needed - 1)}`,
    `${Math.min(second, needed + 1)} + ${second - Math.min(second, needed + 1)}`,
    `0 + ${second}`,
    `${second} + 0`,
    `${Math.max(0, needed - 2)} + ${second - Math.max(0, needed - 2)}`,
    `${Math.floor(second / 2)} + ${second - Math.floor(second / 2)}`,
  ];

  for (const item of candidates) {
    const parts = item.split("+").map((p) => Number(p.trim()));
    const isValidSum = parts[0] + parts[1] === second;
    const isCorrect = item === correct;
    const isReversedCorrect = `${remainder} + ${needed}` === item;
    if (isValidSum && !isCorrect && !isReversedCorrect && !wrongs.includes(item)) {
      wrongs.push(item);
    }
  }

  const desiredCount = needed >= 3 ? 4 : 3;
  const options = [correct, ...wrongs].slice(0, desiredCount);
  return shuffle(options);
}

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

function playSuccessTone() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  const ctx = new AudioContextClass();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = 660;
  gain.gain.value = 0.0001;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28);
  osc.stop(ctx.currentTime + 0.3);
}

function Circle({ x, y, label, tone = "active" }) {
  const palette = {
    active: "fill-blue-500 stroke-blue-700",
    secondary: "fill-red-500 stroke-red-700",
    passive: "fill-white stroke-blue-200",
    muted: "fill-red-200 stroke-red-400",
    done: "fill-blue-500 stroke-blue-700",
  };

  return (
    <motion.g initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.25 }}>
      <circle cx={x} cy={y} r="24" className={cn("stroke-2", palette[tone])} />
      {label ? (
        <text x={x} y={y + 6} textAnchor="middle" className="fill-white text-[15px] font-bold">
          {label}
        </text>
      ) : null}
    </motion.g>
  );
}

function Board({ first, second, step, needed, remainder }) {
  const circles = useMemo(() => {
    const result = [];

    const showFirst = step >= 1;
    const showSecond = step >= 2;
    const showSplit = step >= 3;
    const showMoved = step >= 4;
    const showDone = step >= 5;

    for (let i = 0; i < 20; i += 1) {
      result.push({ ...POSITIONS[i], tone: "passive", key: `base-${i}` });
    }

    if (showFirst) {
      for (let i = 0; i < first; i += 1) {
        result[i] = { ...POSITIONS[i], tone: showDone ? "done" : "active", key: `first-${i}` };
      }
    }

    if (showSecond && !showSplit) {
      for (let i = 0; i < second; i += 1) {
        const idx = 10 + i;
        result[idx] = { ...POSITIONS[idx], tone: "secondary", key: `second-${i}` };
      }
    }

    if (showSplit && !showMoved) {
      for (let i = 0; i < needed; i += 1) {
        const idx = 10 + i;
        result[idx] = { ...POSITIONS[idx], tone: "secondary", label: "→", key: `need-${i}` };
      }
      for (let i = 0; i < remainder; i += 1) {
        const idx = 10 + needed + i;
        result[idx] = { ...POSITIONS[idx], tone: "secondary", key: `rem-${i}` };
      }
    }

    if (showMoved) {
      for (let i = 0; i < first; i += 1) {
        result[i] = { ...POSITIONS[i], tone: showDone ? "done" : "active", key: `kept-${i}` };
      }
      for (let i = 0; i < needed; i += 1) {
        const idx = first + i;
        result[idx] = { ...POSITIONS[idx], tone: "secondary", key: `moved-${i}` };
      }
      for (let i = 0; i < remainder; i += 1) {
        const idx = 10 + i;
        result[idx] = { ...POSITIONS[idx], tone: "secondary", key: `remain-${i}` };
      }
    }

    return result;
  }, [first, second, step, needed, remainder]);

  return (
    <div className="w-full overflow-x-auto rounded-3xl border bg-white shadow-sm">
      <svg viewBox="0 0 330 330" className="mx-auto h-[420px] w-full max-w-[620px]">
        <rect x="15" y="15" width="300" height="135" rx="18" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
        <rect x="15" y="190" width="300" height="115" rx="18" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
        <line x1="15" y1="172" x2="315" y2="172" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 6" />
        <line x1="15" y1="75" x2="315" y2="75" stroke="#e2e8f0" strokeWidth="2" />
        <line x1="15" y1="247" x2="315" y2="247" stroke="#e2e8f0" strokeWidth="2" />
        <text x="290" y="165" className="fill-slate-400 text-[12px] font-semibold">10</text>
        {circles.map((circle, index) => (
          <Circle key={circle.key || index} {...circle} />
        ))}
      </svg>
    </div>
  );
}

function StepText({ mode, step, first, second, needed, remainder, showQuestion }) {
  const texts = [
    `Nézzük meg a feladatot: ${first} + ${second}`,
    `Rakjuk ki az első számot a felső táblába!`,
    `Rakjuk ki az alsó táblába a másik számot is!`,
    mode === "practice" && showQuestion
      ? `Kérdés: mennyi kell még ${first}-hez, hogy 10 legyen?`
      : `Töltsük fel először az első táblán az üres helyeket!`,
    mode === "practice" && showQuestion
      ? `Kérdés: mennyit tettünk át?`
      : `Mennyit tettünk át?`,
    mode === "practice" && showQuestion
      ? `Kérdés: hogyan bontsuk fel a ${second}-t?`
      : `A bontás: ${second} = ${needed} + ${remainder}`,
    `Mi lesz a bontott számolás?`,
    `A bontott számolás: ${first} + ${needed} + ${remainder}`,
    `Hogy tudjuk ezt egyszerűbben leírni?`,
    `Egyszerűbben: 10 + ${remainder}`,
    `Kész: ${first} + ${second} = ${first + second}`,
  ];

  return <div className="min-h-[76px] rounded-2xl bg-slate-50 p-4 text-center text-xl font-semibold text-slate-700">{texts[step]}</div>;
}

function AnswerChoices({ options, selected, onSelect, wrongChoice }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {options.map((option) => {
        const isSelected = selected === option;
        const isWrong = wrongChoice === option;
        return (
          <Button
            key={option}
            variant="outline"
            className={cn(
              "h-16 rounded-2xl text-xl font-bold",
              isSelected && "border-sky-500 bg-sky-50",
              isWrong && "border-red-500 bg-red-50 text-red-700"
            )}
            onClick={() => onSelect(option)}
          >
            {option}
          </Button>
        );
      })}
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState("setup");
  const [mode, setMode] = useState("demo");
  const [taskType, setTaskType] = useState("teacher");
  const [topic, setTopic] = useState("9");
  const [answerMode, setAnswerMode] = useState("mixed");
  const [soundOn, setSoundOn] = useState(true);
  const [firstInput, setFirstInput] = useState("8");
  const [secondInput, setSecondInput] = useState("5");
  const [task, setTask] = useState({ first: 8, second: 5 });
  const [step, setStep] = useState(0);
  const [tries, setTries] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [wrongChoice, setWrongChoice] = useState("");
  const [message, setMessage] = useState("");

  const first = task.first;
  const second = task.second;
  const needed = Math.max(0, 10 - first);
  const remainder = Math.max(0, second - needed);
  const correctNeed = String(needed);
  const correctRemain = String(remainder);
  const correctTotal = String(first + second);
  const correctSplit = `${needed} + ${remainder}`;

  const splitOptions = useMemo(() => buildWrongPairs(second, needed, remainder), [second, needed, remainder]);
  const numberOptions = useMemo(() => {
    const candidates = [correctNeed, String(Math.max(0, needed - 1)), String(needed + 1)];
    return shuffle([...new Set(candidates)]).slice(0, 3);
  }, [correctNeed, needed]);
  const remainOptions = useMemo(() => {
    const candidates = [correctRemain, String(Math.max(0, remainder - 1)), String(remainder + 1)];
    return shuffle([...new Set(candidates)]).slice(0, 3);
  }, [correctRemain, remainder]);
  const totalOptions = useMemo(() => {
    const candidates = [correctTotal, String(first + second - 1), String(first + second + 1), String(10 + remainder + 2)];
    return shuffle([...new Set(candidates)]).slice(0, needed >= 3 ? 4 : 3);
  }, [correctTotal, first, second, remainder, needed]);

  const maxStep = 10;
  const isPracticeQuestion = mode === "practice" && [3, 4, 5, 6, 8].includes(step);

  useEffect(() => {
    if (screen === "task" && step === maxStep && soundOn) {
      playSuccessTone();
    }
  }, [screen, step, soundOn]);

  function resetTaskState() {
    setStep(0);
    setTries(0);
    setSelectedAnswer("");
    setWrongChoice("");
    setMessage("");
  }

  function startTask() {
    let nextTask;
    if (taskType === "teacher") {
      const firstNum = Number(firstInput);
      const secondNum = Number(secondInput);
      if (Number.isNaN(firstNum) || Number.isNaN(secondNum) || firstNum < 0 || firstNum > 19 || secondNum < 1 || secondNum > 10 || firstNum + secondNum > 20) {
        setMessage("Adj meg 0 és 19 közötti első számot, 1 és 10 közötti második számot, és az összeg ne legyen 20-nál több.");
        return;
      }
      nextTask = { first: firstNum, second: secondNum };
    } else {
      nextTask = getRandomTask(topic);
    }
    setTask(nextTask);
    resetTaskState();
    setScreen("task");
  }

  function generateNewRandom() {
    const nextTask = taskType === "teacher" ? task : getRandomTask(topic);
    setTask(nextTask);
    resetTaskState();
  }

  function currentCorrectAnswer() {
    if (step === 3) return correctNeed;
    if (step === 4) return correctNeed;
    if (step === 5) return correctSplit;
    if (step === 6) return `${first} + ${needed} + ${remainder}`;
    if (step === 8) return `10 + ${remainder}`;
    return "";
  }

  function currentOptions() {
    if (step === 3 || step === 4) return numberOptions;
    if (step === 5) return splitOptions;
    if (step === 6) {
      const options = shuffle([
        `${first} + ${needed} + ${remainder}`,
        `${first} + ${remainder} + ${needed}`,
        `${first} + ${second}`,
      ]);
      return [...new Set(options)].slice(0, 3);
    }
    if (step === 8) {
      const options = shuffle([
        `10 + ${remainder}`,
        `${first} + ${remainder}`,
        `10 + ${needed}`,
      ]);
      return [...new Set(options)].slice(0, 3);
    }
    return [];
  }

  function submitAnswer(answer) {
    const correct = currentCorrectAnswer();
    setSelectedAnswer(answer);
    if (answer === correct) {
      setWrongChoice("");
      setTries(0);
      setMessage("Jó válasz!");
      setTimeout(() => {
        setMessage("");
        setStep((prev) => Math.min(prev + 1, maxStep));
      }, 500);
      return;
    }

    setWrongChoice(answer);
    if (tries === 0) {
      setTries(1);
      setMessage("Ez most nem jó. Próbáld újra!");
    } else {
      setMessage(`A helyes válasz: ${correct}`);
      setTimeout(() => {
        setWrongChoice("");
        setMessage("");
        setTries(0);
        setStep((prev) => Math.min(prev + 1, maxStep));
      }, 1100);
    }
  }

  function nextStep() {
    if (mode === "practice" && isPracticeQuestion && answerMode !== "spoken") return;
    setMessage("");
    setWrongChoice("");
    setSelectedAnswer("");
    setTries(0);
    setStep((prev) => Math.min(prev + 1, maxStep));
  }

  function previousStep() {
    setMessage("");
    setWrongChoice("");
    setSelectedAnswer("");
    setTries(0);
    setStep((prev) => Math.max(prev - 1, 0));
  }

  if (screen === "setup") {
    return (
      <div className="min-h-screen bg-slate-100 p-4 md:p-8">
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="rounded-[24px] shadow-lg">
            <CardHeader>
              <CardTitle className="text-3xl md:text-4xl">Töltsük fel 10-re!</CardTitle>
              <p className="text-lg text-slate-600">Összeadás korongokkal a 20-as számkörben</p>
            </CardHeader>
            <CardContent className="grid gap-8">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <Label className="text-lg font-bold">Mód</Label>
                  <RadioGroup value={mode} onValueChange={setMode} className="gap-3">
                    {MODELS.map((item) => (
                      <Label key={item.value} className="flex cursor-pointer items-center gap-3 rounded-2xl border bg-white p-4 text-lg">
                        <RadioGroupItem value={item.value} />
                        {item.label}
                      </Label>
                    ))}
                  </RadioGroup>
                </div>

                <div className="space-y-3">
                  <Label className="text-lg font-bold">Feladattípus</Label>
                  <RadioGroup value={taskType} onValueChange={setTaskType} className="gap-3">
                    {TASK_TYPES.map((item) => (
                      <Label key={item.value} className="flex cursor-pointer items-center gap-3 rounded-2xl border bg-white p-4 text-lg">
                        <RadioGroupItem value={item.value} />
                        {item.label}
                      </Label>
                    ))}
                  </RadioGroup>
                </div>
              </div>

              {taskType === "teacher" ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="firstInput" className="text-lg font-bold">Első tag</Label>
                    <Input id="firstInput" value={firstInput} onChange={(e) => setFirstInput(e.target.value)} className="h-14 rounded-2xl text-2xl" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="secondInput" className="text-lg font-bold">Második tag</Label>
                    <Input id="secondInput" value={secondInput} onChange={(e) => setSecondInput(e.target.value)} className="h-14 rounded-2xl text-2xl" />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <Label className="text-lg font-bold">Téma</Label>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                    {TOPICS.map((item) => (
                      <Button
                        key={item.value}
                        variant={topic === item.value ? "default" : "outline"}
                        className="h-16 rounded-2xl text-lg"
                        onClick={() => setTopic(item.value)}
                      >
                        {item.label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <Label className="text-lg font-bold">Válaszadás</Label>
                  <RadioGroup value={answerMode} onValueChange={setAnswerMode} className="gap-3">
                    {ANSWER_MODES.map((item) => (
                      <Label key={item.value} className="flex cursor-pointer items-center gap-3 rounded-2xl border bg-white p-4 text-lg">
                        <RadioGroupItem value={item.value} />
                        {item.label}
                      </Label>
                    ))}
                  </RadioGroup>
                </div>

                <div className="flex items-start justify-between rounded-2xl border bg-white p-5">
                  <div>
                    <Label className="text-lg font-bold">Sikerhang</Label>
                    <p className="mt-1 text-sm text-slate-600">A helyes megoldás végén egy rövid, diszkrét hang szól.</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {soundOn ? <Volume2 className="h-5 w-5 text-slate-600" /> : <VolumeX className="h-5 w-5 text-slate-400" />}
                    <Switch checked={soundOn} onCheckedChange={setSoundOn} />
                  </div>
                </div>
              </div>

              {message ? <div className="rounded-2xl bg-red-50 p-4 text-base font-semibold text-red-700">{message}</div> : null}

              <Button className="h-16 rounded-2xl text-xl font-bold" onClick={startTask}>
                Indítás
              </Button>
            </CardContent>
          </Card>

          <Card className="rounded-[24px] shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl">Előnézet</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-2xl bg-slate-50 p-4 text-lg text-slate-700">
                <p><strong>Mód:</strong> {MODELS.find((m) => m.value === mode)?.label}</p>
                <p><strong>Feladattípus:</strong> {TASK_TYPES.find((t) => t.value === taskType)?.label}</p>
                <p><strong>Téma:</strong> {taskType === "teacher" ? `${firstInput} + ${secondInput}` : TOPICS.find((t) => t.value === topic)?.label}</p>
                <p><strong>Válaszadás:</strong> {ANSWER_MODES.find((a) => a.value === answerMode)?.label}</p>
              </div>
              <Board first={8} second={5} step={4} needed={2} remainder={3} />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const operationText = step >= maxStep ? `${first} + ${second} = ${first + second}` : `${first} + ${second} = ?`;
  const canClickAnswer = mode === "practice" && answerMode !== "spoken" && isPracticeQuestion;
  const boardStep = Math.min(step, 5);

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <Card className="rounded-[28px] shadow-lg">
          <CardContent className="space-y-6 p-6 md:p-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  {mode === "demo" ? "Bemutatás mód" : "Kérdezős gyakorlás"}
                </div>
                <div className="text-4xl font-black tracking-tight text-slate-800 md:text-5xl">{operationText}</div>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="rounded-2xl" onClick={() => { setScreen("setup"); resetTaskState(); }}>
                  <Home className="mr-2 h-4 w-4" /> Kezdőlap
                </Button>
                <Button variant="outline" className="rounded-2xl" onClick={generateNewRandom}>
                  <RotateCcw className="mr-2 h-4 w-4" /> Új feladat
                </Button>
              </div>
            </div>

            <StepText mode={mode} step={step} first={first} second={second} needed={needed} remainder={remainder} showQuestion />

            <Board first={first} second={second} step={boardStep} needed={needed} remainder={remainder} />

            <AnimatePresence mode="wait">
              {canClickAnswer ? (
                <motion.div
                  key={`answers-${step}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4"
                >
                  <AnswerChoices options={currentOptions()} selected={selectedAnswer} onSelect={submitAnswer} wrongChoice={wrongChoice} />
                </motion.div>
              ) : null}
            </AnimatePresence>

            {mode === "practice" && answerMode !== "click" && isPracticeQuestion ? (
              <div className="rounded-2xl bg-amber-50 p-4 text-lg font-semibold text-amber-800">
                Itt a gyerekek szóban válaszolnak, te pedig a Következő lépés gombbal haladhatsz tovább.
              </div>
            ) : null}

            {message ? (
              <div className={cn(
                "rounded-2xl p-4 text-lg font-semibold",
                message.startsWith("Jó") ? "bg-blue-50 text-blue-700" : message.startsWith("A helyes") ? "bg-blue-50 text-blue-700" : "bg-red-50 text-red-700"
              )}>
                {message}
              </div>
            ) : null}

            {step === maxStep ? (
              <div className="flex items-center justify-center gap-3 rounded-3xl bg-blue-50 p-5 text-2xl font-bold text-blue-700">
                <CheckCircle2 className="h-8 w-8" />
                Ügyes voltál! A megoldás: {first + second}
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-3">
              <Button variant="outline" className="h-14 rounded-2xl text-lg" onClick={previousStep} disabled={step === 0}>
                Vissza
              </Button>
              <Button className="h-14 rounded-2xl text-lg font-bold" onClick={nextStep} disabled={canClickAnswer}>
                Következő lépés
              </Button>
              <Button variant="outline" className="h-14 rounded-2xl text-lg" onClick={generateNewRandom}>
                Még egy feladat
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
