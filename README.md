# 🎹 Piano no Ar

**[▶️ Abrir o piano](https://nathaliafranca.github.io/piano-no-ar/)**

Aprenda a **posição dos dedos no piano** tocando no ar, na frente da webcam. Cada dedo é uma tecla: dobrou o dedo, tocou a nota. O app confere se você usou o dedo certo.

## A ideia: a posição de Dó

É a primeira posição que se aprende no piano. Cada dedo tem um número (1 = polegar … 5 = mindinho) e fica sempre na mesma tecla:

| | 5 | 4 | 3 | 2 | 1 | | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **mão esquerda** | Dó | Ré | Mi | Fá | Sol | **mão direita** | Dó | Ré | Mi | Fá | Sol |

## O que tem

- **🎯 Calibração:** você coloca as mãos relaxadas "no piano" e o app aprende como são os seus dedos em repouso. Depois dá pra testar dedo por dedo e ajustar a sensibilidade.
- **✋ Conheça seus dedos:** o app pede "dedo 3 da mão direita" e confere. Se errar, diz qual dedo você usou.
- **🏋️ Exercícios:** sobe e desce (cada mão), dedos pulados, polegar e mindinho, mãos juntas e acordes.
- **🎵 Músicas com dedilhado:** Ode à Alegria (mão direita e mão esquerda), Jingle Bells (refrão) e Mary tinha um carneirinho. Todas de domínio público e cabem nas 5 notas.
- **Dois modos:** ⏸ **espera** (o app espera você acertar cada nota) e ⏱ **ritmo** (as notas caem no tempo do metrônomo), com 3 velocidades.
- **⭐ Progresso:** estrelas por exercício e música, salvas só no seu navegador.
- **🎹 Tocar livre**.

Sem câmera também funciona: teclado do computador (`A S D F G` = mão esquerda 5→1, `H J K L Ç` = mão direita 1→5) ou clicando nas teclas.

## Como ele sabe que o dedo dobrou?

O MediaPipe Hand Landmarker devolve, além dos pontos na imagem, a mão em **3D em metros** (`worldLandmarks`). Pra cada dedo o app mede a **retidão**: a distância da base até a ponta dividida pelo comprimento somado dos ossos. Dedo esticado ≈ 1, dobrado, menos.

Como isso é medido em 3D, não depende do ângulo em que a mão aparece na câmera. O toque acontece quando a retidão cai mais que um limite em relação ao repouso daquele dedo (vindo da calibração). Tem uma folga entre "desceu" e "subiu" pra não ficar piscando. O repouso se ajusta devagar enquanto você toca, porque a mão relaxa com o tempo.

Qual mão é qual vem da posição na tela: a imagem é espelhada, então a mão à esquerda da tela é a sua esquerda.

## 🔒 Privacidade

A câmera é processada **só no aparelho**. Calibração, sensibilidade e progresso ficam no `localStorage` do navegador.

## Por dentro

- `js/maos.js`: leitura das mãos, calibração e detecção de toque
- `js/musicas.js`: exercícios e músicas (notação simples: `"E E F G. D- C2"`)
- `js/som.js`: piano sintetizado (harmônicos + filtro que escurece a nota), metrônomo e efeitos
- `js/app.js`: telas, lição dos dedos, tocador (espera/ritmo) e desenho do teclado

## Rodar localmente

```bash
python -m http.server 8000
# abra http://localhost:8000
```
