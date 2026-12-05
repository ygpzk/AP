# Il modello delle persone

`pphumanseg-192.onnx` è **PP-HumanSeg Mobile** (PaddleSeg / OpenCV Zoo), licenza **Apache 2.0**.

- Ingresso: `x`, `[1, 3, 192, 192]`, RGB normalizzato `(x / 255 - 0,5) / 0,5`.
- Uscita: `save_infer_model/scale_0.tmp_1`, `[1, 2, 192, 192]`: canale 0 fondo, canale 1 persona.
- 6.163.938 byte. Gira con Windows ML (DirectX o CPU) da `persone.cs` → `cache/persone.exe`.
- Non è nel repository: va scaricato dal pacchetto o copiato accanto a questo file.

Origine:
<https://huggingface.co/opencv/human_segmentation_pphumanseg/resolve/main/human_segmentation_pphumanseg_2023mar.onnx>

Senza `pphumanseg-192.onnx` la copertura dei muri «dietro di me» non parte: i pezzi restano davanti.
