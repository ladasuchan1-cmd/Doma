"""Malíř: z popisů (a případně předloh) maluje obrázky modelem FLUX.2 klein 4B (Apache 2.0) na procesoru.
   python maluj.py ukoly.json [slozka]   úkol = {id, popis, w, h, seme, predlohy:[cesty], kroku}
   Seznam se před každým obrázkem čte znovu, takže pořadí jde měnit za běhu; co už je namalované, se přeskočí."""
import sys, json, os, time, hashlib, gc
import torch
from PIL import Image
Z = os.path.dirname(os.path.abspath(__file__)); M = Z + '/model'; ven = sys.argv[2] if len(sys.argv) > 2 else Z + '/ven'
os.makedirs(ven, exist_ok=True); os.makedirs(Z + '/slova', exist_ok=True)
torch.set_num_threads(os.cpu_count() or 4); torch.set_grad_enabled(False)
def zmensi(i, plocha=430 * 430):
    k = min(1, (plocha / (i.width * i.height)) ** .5); return i.resize((round(i.width * k / 16) * 16, round(i.height * k / 16) * 16), Image.LANCZOS)
klic = lambda p: Z + '/slova/' + hashlib.sha1(p.encode()).hexdigest()[:20] + '.pt'
def fronta(): return [u for u in json.load(open(sys.argv[1], encoding='utf-8')) if not os.path.exists(f"{ven}/{u['id']}.png")]
def slova(popisy):
    from transformers import AutoTokenizer, Qwen3ForCausalLM, AutoConfig
    from diffusers import Flux2KleinPipeline
    tok = AutoTokenizer.from_pretrained(M + '/tokenizer'); cfg = AutoConfig.from_pretrained(M + '/text_encoder'); cfg.num_hidden_layers = 28   # model bere stavy z vrstev 9, 18 a 27
    if getattr(cfg, 'layer_types', None): cfg.layer_types = cfg.layer_types[:28]
    enc = Qwen3ForCausalLM.from_pretrained(M + '/text_encoder', config=cfg, dtype=torch.bfloat16).eval()
    for p in popisy:
        t = time.time(); torch.save(Flux2KleinPipeline._get_qwen3_prompt_embeds(enc, tok, p, dtype=torch.bfloat16, device='cpu').clone(), klic(p)); print('slova', round(time.time() - t, 1), 's', p[:60], flush=True)
def malir():
    from diffusers import Flux2KleinPipeline, Flux2Transformer2DModel, AutoencoderKLFlux2, FlowMatchEulerDiscreteScheduler
    tr = Flux2Transformer2DModel.from_pretrained(M + '/transformer', torch_dtype=torch.bfloat16).eval(); vae = AutoencoderKLFlux2.from_pretrained(M + '/vae', torch_dtype=torch.bfloat16).eval()
    p = Flux2KleinPipeline(scheduler=FlowMatchEulerDiscreteScheduler.from_pretrained(M + '/scheduler'), vae=vae, text_encoder=None, tokenizer=None, transformer=tr, is_distilled=True); p.set_progress_bar_config(disable=True); return p
pipe = None
while u := fronta():
    chybi = list(dict.fromkeys(x['popis'] for x in u if not os.path.exists(klic(x['popis']))))
    if chybi: pipe = None; gc.collect(); slova(chybi); gc.collect(); continue
    pipe = pipe or malir(); x = next((x for x in u if all(os.path.exists(p) for p in x.get('predlohy', []))), None)
    if not x: print('chybí předlohy pro', [y['id'] for y in u]); break
    t = time.time(); pr = [zmensi(Image.open(p).convert('RGB')) for p in x.get('predlohy', [])]
    o = pipe(image=pr or None, prompt_embeds=torch.load(klic(x['popis'])), height=x['h'], width=x['w'], num_inference_steps=x.get('kroku', 4), guidance_scale=1.0, generator=torch.Generator().manual_seed(x.get('seme', 1))).images[0]
    o.save(f"{ven}/{x['id']}.png"); print(x['id'], round(time.time() - t), 's', 'zbývá', len(u) - 1, flush=True)
