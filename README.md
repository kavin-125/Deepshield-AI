# DeepShield AI -- Deepfake Image and Video Detection

## Overview

DeepShield AI is an AI-based web application designed to detect
potentially fake or manipulated images and videos. It analyses uploaded
media using Deep Learning techniques and provides a **REAL / FAKE**
prediction with a confidence score.

The project aims to help users perform a preliminary check of digital
media authenticity and identify content that may have been manipulated.

> **Important:** A model prediction and its confidence score are not
> final proof that media is real or fake. Results should be treated as a
> preliminary assessment.

## Objectives

-   Detect potentially fake and manipulated images.
-   Analyse video content.
-   Apply Deep Learning for media classification.
-   Display prediction results with confidence scores.
-   Provide a simple, user-friendly web application.

## Technology Stack

  Technology        Purpose
  ----------------- ----------------------------
  React.js          Frontend development
  Python            Backend programming
  FastAPI           API development
  PyTorch           Deep Learning
  EfficientNet-B0   Image classification
  OpenCV            Image and video processing
  Firebase          User authentication

## System Workflow

1.  **User authentication:** Users create an account or sign in using
    Firebase Authentication.
2.  **Media upload:** The user uploads an image or video through the web
    interface.
3.  **Media processing:** OpenCV is used for image processing and video
    frame extraction.
4.  **AI analysis:** The processed media is analysed using the
    EfficientNet-B0 model.
5.  **Result display:** The dashboard displays a REAL / FAKE prediction
    and its confidence score.

## System Architecture

``` text
User
  |
  v
React.js Frontend
  |
  v
Python + FastAPI Backend
  |
  v
OpenCV
(Preprocessing / Frame Extraction)
  |
  v
EfficientNet-B0 Model
  |
  v
Prediction Result
(REAL / FAKE + Confidence Score)
```

## Main Modules

  Module                   Description
  ------------------------ ---------------------------------------------------
  Login and Registration   User authentication
  Dashboard                Main application interface
  Image Detection          Checks uploaded images for potential manipulation
  Video Detection          Analyses video frames
  AI Prediction            Classifies the processed media
  Result Display           Shows detection results and confidence
  History                  Stores previous detection records

## Datasets and Research References

The project presentation refers to the following research datasets and
works:

-   **MesoNet** -- Afchar et al. (2018).
-   **FaceForensics++** -- Rössler et al. (2019).
-   **Celeb-DF** -- Li et al. (2020).
-   **DeepFake Detection Challenge (DFDC) dataset** -- Dolhansky et
    al. (2020).
-   **EfficientNet** -- Tan and Le (2019).

These are references cited in the project presentation. The exact
training dataset and model-training configuration should be documented
according to the implementation actually used.

## Results and Evaluation

The application is intended to return a REAL / FAKE prediction with a
confidence score.

The project presentation does not yet provide measured test results. Add
the values after evaluating the implemented model on a suitable test
dataset.

  Metric      Test result
  ----------- ----------------
  Accuracy    To be measured
  Precision   To be measured
  Recall      To be measured
  F1-score    To be measured

## Advantages

-   User-friendly interface.
-   Automated image analysis.
-   AI-based media classification.
-   Video frame analysis.
-   Preliminary support for identifying manipulated content.

## Future Enhancements

-   Improve model performance using larger and more diverse datasets.
-   Support real-time video analysis.
-   Add explainable AI visualisations.
-   Support additional image formats.
-   Improve robustness against newly emerging deepfake techniques.

## Limitations

-   Detection performance depends on the model, training data, and
    quality of the uploaded media.
-   New or unseen manipulation methods may affect prediction
    reliability.
-   A confidence score represents the model's estimate, not a guarantee.
-   The system should be used as a preliminary screening tool, not as
    definitive forensic proof.

## Conclusion

DeepShield AI combines a React.js frontend, Python and FastAPI backend,
OpenCV media processing, and a Deep Learning model to provide
preliminary analysis of potentially manipulated images and videos. It
aims to make digital media authenticity checks more accessible through a
simple web application.

## References

1.  D. Afchar, V. Nozick, J. Yamagishi and I. Echizen, "MesoNet: A
    compact facial video forgery detection network," IEEE WIFS, 2018.
2.  D. Güera and E. J. Delp, "Deepfake video detection using recurrent
    neural networks," IEEE AVSS, 2018.
3.  M. Tan and Q. V. Le, "EfficientNet: Rethinking model scaling for
    convolutional neural networks," ICML, 2019.
4.  A. Rössler et al., "FaceForensics++: Learning to detect manipulated
    facial images," ICCV, 2019.
5.  Y. Li, X. Yang, P. Sun, H. Qi and S. Lyu, "Celeb-DF: A large-scale
    challenging dataset for DeepFake forensics," CVPR, 2020.
6.  B. Dolhansky et al., "The DeepFake Detection Challenge (DFDC)
    dataset," arXiv:2006.07397, 2020.
