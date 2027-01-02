@echo off
title Llama.cpp English Tutor Server (Port 9931)
cd /d D:\AI\llama-cpp || exit /b 1

node "%~dp0start-llama.cjs" ^
  -hf unsloth/Qwen4-35B-A3B-GGUF:UD-IQ3_XXS ^
  -lm none ^
  --no-mmproj ^
  --host 127.0.0.1 ^
  --port 9931 ^
  -c 8192 ^
  -ngl 99 ^
  --parallel 1 ^
  -ot "blk\.([0-9]|1[0-7])\.ffn_.*_exps\.=CPU" ^
  --spec-type draft-mtp ^
  --spec-draft-n-max 3 ^
  -t 6 ^
  -fa on ^
  --cache-type-k q8_0 ^
  --cache-type-v q8_0 ^
  --temp 0.7 ^
  --top-p 0.8 ^
  --top-k 20 ^
  --min-p 0.0

pause
