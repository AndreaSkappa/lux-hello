import '@servicenow/sdk/global'

declare global {
    namespace Now {
        namespace Internal {
            interface Keys extends KeysRegistry {
                explicit: {
                    'aiux-color-swatch|lux-hello': {
                        table: 'sys_aix_color_swatch'
                        id: '3266de56d283576363c84b5283f76754'
                    }
                    'aiux-dependency|action-dialogs.js': {
                        table: 'sys_aix_dependency'
                        id: 'a51e3755407c75f1ed9ad9ea34e7a27d'
                    }
                    'aiux-dependency|detail-panels.js': {
                        table: 'sys_aix_dependency'
                        id: '9ef69c0a6344244d6e26272afaff5552'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-command-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: 'a1987961e4a834909ceadb4938681a35'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-execution-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '5a58b528f9358bde4da3f74c1acdac63'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-governance-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '72acc4894494c9f174cfee95ea8327d3'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '02cb6c7a84b31f1ef3f16c13a2065b3b'
                        deleted: true
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '7f8083186d5023d86017c503961098bd'
                        deleted: true
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-predict-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '0924e4423cf926e2c3b4beec48a17633'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-risks-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: 'b21be1b789d835cb102d2c9633bfd1ea'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-studio-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: 'eeffa6c7631e63286f91ab618dd53f0a'
                    }
                    'aiux-experience-prop|appHeadCss': {
                        table: 'sys_aix_experience_properties'
                        id: '1bbae47078e6acd7ada36e3ca38126f2'
                    }
                    'aiux-experience-prop|appPlatform': {
                        table: 'sys_aix_experience_properties'
                        id: '94cb24c48623ee6e4d1422c66fb5bb6a'
                    }
                    'aiux-experience-prop|appTailwindCss': {
                        table: 'sys_aix_experience_properties'
                        id: '3232e95486c2e7c3c443545fe408a3f7'
                    }
                    'aiux-experience|lux-hello': {
                        table: 'sys_aix_experience'
                        id: '07a152bbbc96c990b686cebdc9a63c0c'
                    }
                    'aiux-layout-widget|lifecycle': {
                        table: 'sys_aix_widget'
                        id: 'd26221a80a58aac443db27b8be5caa8d'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-command-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '37823e3aff6519fc890b60ec9869f3cf'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-command-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '45730044af6823f62148096563504146'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-execution-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '6453351cb167fde5b6fece33ac2ca523'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-execution-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '6dfff854a40207887f44ada4619fcd6b'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-governance-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '6538ccb731e6c2594ccc59aa359bc0ad'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-governance-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '4d50015e8f0f27fe58de74a0ac1c2c04'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-predict-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'ff8b7e1e3b732a6b3864c68dffba64e2'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-predict-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '4eaa752605c49e6c75938873bcd49344'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-risks-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'a7ebd3f76dbd991392a001ae925a7137'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-risks-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '53bb49feee630e92c79aae8de936a212'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-studio-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '9b97ef669459d0e7860945223fbb7b1b'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-command-page': {
                        table: 'sys_aix_widget'
                        id: '5f67502a0a89b92c5defcc8052573051'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-execution-page': {
                        table: 'sys_aix_widget'
                        id: '2f7b360e1904f7cb03cdeb7db2cf54d2'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-governance-page': {
                        table: 'sys_aix_widget'
                        id: '2a8eec0b3117b581cc33d73f9a5a64c1'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_widget'
                        id: 'b88e4392d1d2717d53530af107cc7422'
                        deleted: true
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_widget'
                        id: 'c2014fb50562cee126017d70f23815d1'
                        deleted: true
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-predict-page': {
                        table: 'sys_aix_widget'
                        id: '91f8f629a248d7b1095a097be7469c2c'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-risks-page': {
                        table: 'sys_aix_widget'
                        id: '03883d5a0ea79c456fcdcd266254c9ba'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-studio-page': {
                        table: 'sys_aix_widget'
                        id: '3ef816123e51862a0fde9a6060789abb'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-command-page': {
                        table: 'sys_aix_page'
                        id: 'd93455021a6d9d8e1c4f02a3c3938ab9'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-execution-page': {
                        table: 'sys_aix_page'
                        id: '0bb89a639d05787add60db851021aea0'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-governance-page': {
                        table: 'sys_aix_page'
                        id: 'eb6dd982acf99cf639f97962b4c3c61a'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_page'
                        id: '77a3ac6a5fd617c8082989bfc8a3b6e1'
                        deleted: true
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_page'
                        id: '09eab14f1bc260b2afd599a739a644e9'
                        deleted: true
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-predict-page': {
                        table: 'sys_aix_page'
                        id: '46f8a61931af81e32204e470b2834e6a'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-risks-page': {
                        table: 'sys_aix_page'
                        id: '183430d06f2f1a2242d42341137ff229'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-studio-page': {
                        table: 'sys_aix_page'
                        id: '7665b89e571b9f62d9bce9889f74f5e2'
                    }
                    'aiux-project|x-dei-lux-hello-lux-hello': {
                        table: 'sys_aix_project'
                        id: 'fb53a30c1fed99daed623080b28993db'
                    }
                    'aiux-theme|lux-hello': {
                        table: 'sys_aix_theme'
                        id: '35ce2da8c84d695d4386bc783c3872d7'
                    }
                    'aiux-widget|x-dei-lux-hello-lux-hello-hello-world': {
                        table: 'sys_aix_widget'
                        id: '22abcf08a1b1b6aa9bb8fe39b712df7a'
                    }
                    bom_json: {
                        table: 'sys_module'
                        id: 'eadfe6411ba24eedbbad41f1b5eda282'
                    }
                    package_json: {
                        table: 'sys_module'
                        id: '0987e605f6ab4357a73333c382ab3e04'
                    }
                    'sys-analytics-app|lux-hello': {
                        table: 'sys_analytics_app'
                        id: 'b66ce2425f7e83df7f7163656254fcfc'
                    }
                }
                composite: [
                    {
                        table: 'sn_glider_source_artifact'
                        id: '471118dca52c4e3987bb54828b4ead47'
                        key: {
                            name: 'aiux-source fb53a30c1fed99daed623080b28993db'
                        }
                    },
                    {
                        table: 'sn_glider_source_artifact_m2m'
                        id: '5dee9975af9a438b9fca2bf92b0a89a0'
                        key: {
                            application_file: 'fb53a30c1fed99daed623080b28993db'
                            source_artifact: '471118dca52c4e3987bb54828b4ead47'
                        }
                    },
                ]
            }
        }
    }
}
