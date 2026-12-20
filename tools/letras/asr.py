import sys, json, time, os
from faster_whisper import WhisperModel
modelo, arq, saida = sys.argv[1], sys.argv[2], sys.argv[3]
prompt = open(sys.argv[4]).read() if len(sys.argv) > 4 else None
m = WhisperModel(modelo, device='cpu', compute_type='int8', cpu_threads=2)
import subprocess, numpy as np
raw = subprocess.run(['ffmpeg','-v','error','-i',arq,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout
audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
t0 = time.time()
segs, info = m.transcribe(audio, language=os.environ.get('LIDO_LANG', 'pt'), word_timestamps=True, beam_size=1, vad_filter=False, initial_prompt=prompt, condition_on_previous_text=False)
ws = [[w.start, w.end, w.word] for s in segs for w in (s.words or [])]
json.dump(ws, open(saida, 'w'), ensure_ascii=False)
print(len(ws), 'palavras', round(time.time() - t0), 's', round(info.duration), 's de áudio')
